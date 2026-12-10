'use client'

import React, { useMemo, useState } from 'react'
import {
  X,
  RefreshCw,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CreditCard,
  QrCode,
  Banknote,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, cn } from '@/lib/utils'
import { Transaction } from '@/types/finance'
import { replicateRecurringSubscriptionsAction } from '@/actions/finance'

interface ReplicateSubscriptionsModalProps {
  isOpen: boolean
  onClose: () => void
  cycleId: string
  cycleLabel: string
  allRecurringTransactions: Transaction[]
  currentCycleTransactions: Transaction[]
  onSuccess: (message: string, type: 'success' | 'info') => void
}

interface SubscriptionTemplate {
  key: string
  tx: Transaction
  alreadyInCycle: boolean
}

export function ReplicateSubscriptionsModal({
  isOpen,
  onClose,
  cycleId,
  cycleLabel,
  allRecurringTransactions,
  currentCycleTransactions,
  onSuccess,
}: ReplicateSubscriptionsModalProps) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const existingDescriptionsInCycle = useMemo(() => {
    return new Set(
      currentCycleTransactions.map((tx) => tx.description.trim().toLowerCase())
    )
  }, [currentCycleTransactions])

  const templates = useMemo<SubscriptionTemplate[]>(() => {
    const sorted = [...allRecurringTransactions].sort((a, b) => {
      const dA = a.date ? Number(a.date.slice(0, 10).replace(/-/g, '')) : 0
      const dB = b.date ? Number(b.date.slice(0, 10).replace(/-/g, '')) : 0
      if (dB !== dA) return dB - dA
      const cA = a.created_at ? new Date(a.created_at).getTime() : 0
      const cB = b.created_at ? new Date(b.created_at).getTime() : 0
      return cB - cA
    })

    const map = new Map<string, SubscriptionTemplate>()
    for (const tx of sorted) {
      if (!tx.is_recurring || tx.installment_total !== 1) continue
      const key = tx.description.trim().toLowerCase()
      if (!key || map.has(key)) continue
      map.set(key, {
        key,
        tx,
        alreadyInCycle: existingDescriptionsInCycle.has(key),
      })
    }

    // Disponíveis primeiro, já lançadas depois
    return Array.from(map.values()).sort((a, b) => {
      if (a.alreadyInCycle !== b.alreadyInCycle) {
        return a.alreadyInCycle ? 1 : -1
      }
      return a.tx.description.localeCompare(b.tx.description, 'pt-BR')
    })
  }, [allRecurringTransactions, existingDescriptionsInCycle])

  const availableTemplates = useMemo(
    () => templates.filter((item) => !item.alreadyInCycle),
    [templates]
  )

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys])

  const allAvailableSelected =
    availableTemplates.length > 0 &&
    availableTemplates.every((item) => selectedSet.has(item.key))

  const selectedNetAmount = useMemo(() => {
    return availableTemplates
      .filter((item) => selectedSet.has(item.key))
      .reduce((sum, item) => {
        const val = Number(item.tx.amount)
        return item.tx.type === 'income' ? sum + val : sum - val
      }, 0)
  }, [availableTemplates, selectedSet])

  if (!isOpen) return null

  const toggleItem = (key: string) => {
    setErrorMsg(null)
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
  }

  const handleToggleSelectAll = () => {
    setErrorMsg(null)
    if (allAvailableSelected) {
      setSelectedKeys([])
    } else {
      setSelectedKeys(availableTemplates.map((item) => item.key))
    }
  }

  const handleConfirm = async () => {
    if (selectedKeys.length === 0) return
    setIsSubmitting(true)
    setErrorMsg(null)

    try {
      const res = await replicateRecurringSubscriptionsAction(cycleId, selectedKeys)
      if (res.count > 0) {
        onSuccess(
          `${res.count} assinatura(s) lançada(s) com sucesso para ${cycleLabel}!`,
          'success'
        )
      } else {
        onSuccess(
          res.message || 'As assinaturas selecionadas já estavam lançadas neste ciclo.',
          'info'
        )
      }
      onClose()
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao lançar assinaturas selecionadas.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#0c101a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-start justify-between gap-3 bg-[#111726]/80 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                Lançar Assinaturas
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                Selecione quais deseja lançar em <span className="text-emerald-300 font-medium">{cycleLabel}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-9 w-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Barra de Seleção Rápida */}
        {templates.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.06] bg-[#0f1523] flex items-center justify-between gap-2 shrink-0">
            <div className="text-xs text-slate-400 flex items-center gap-2 min-w-0">
              <span className="whitespace-nowrap">
                <strong className="text-white">{availableTemplates.length}</strong> disponíve{availableTemplates.length === 1 ? 'l' : 'is'}
              </span>
              {templates.length > availableTemplates.length && (
                <span className="text-slate-500 whitespace-nowrap">
                  • {templates.length - availableTemplates.length} já lançada(s)
                </span>
              )}
            </div>

            {availableTemplates.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleToggleSelectAll}
                className={cn(
                  'h-9 px-3 text-xs font-semibold whitespace-nowrap shrink-0 border-white/[0.1] transition-colors',
                  allAvailableSelected
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20'
                    : 'bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]'
                )}
              >
                {allAvailableSelected ? 'Desmarcar tudo' : 'Selecionar tudo'}
              </Button>
            )}
          </div>
        )}

        {/* Corpo com Lista */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {templates.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="h-12 w-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto text-slate-400">
                <RefreshCw className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-white">
                Nenhuma assinatura cadastrada
              </p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Marque a opção de assinatura/recorrência ao criar um lançamento para que ele apareça aqui nos próximos meses.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {templates.map(({ key, tx, alreadyInCycle }) => {
                const isSelected = selectedSet.has(key)
                const isIncome = tx.type === 'income'
                const isCredit = tx.payment_method === 'credit'

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={alreadyInCycle || isSubmitting}
                    onClick={() => toggleItem(key)}
                    className={cn(
                      'w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 min-h-[56px]',
                      alreadyInCycle
                        ? 'bg-[#0d121d]/60 border-white/[0.05] opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm cursor-pointer'
                        : 'bg-[#121827] border-white/[0.07] hover:border-white/[0.16] hover:bg-[#161e30] cursor-pointer'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Checkbox customizado */}
                      <div
                        className={cn(
                          'h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                          alreadyInCycle
                            ? 'bg-white/[0.04] border-white/[0.1] text-slate-500'
                            : isSelected
                            ? 'bg-emerald-500 border-emerald-400 text-black'
                            : 'bg-[#0b101b] border-white/[0.2]'
                        )}
                      >
                        {(alreadyInCycle || isSelected) && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] sm:max-w-[230px]">
                            {tx.description}
                          </span>
                          {alreadyInCycle ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-emerald-500/10 text-emerald-300 border-emerald-500/30 whitespace-nowrap shrink-0"
                            >
                              <CheckCircle2 className="h-2.5 w-2.5 mr-1" />
                              Já lançada
                            </Badge>
                          ) : (
                            <span
                              className={cn(
                                'text-[10px] px-1.5 py-0.5 rounded-md border font-medium whitespace-nowrap shrink-0',
                                isIncome
                                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                  : 'bg-sky-500/10 text-sky-300 border-sky-500/20'
                              )}
                            >
                              {isIncome ? 'Recorrente' : 'Assinatura'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span className="truncate max-w-[110px]">{tx.category}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] whitespace-nowrap shrink-0">
                            {isCredit && <CreditCard className="h-2.5 w-2.5 text-violet-400" />}
                            {tx.payment_method === 'pix' && <QrCode className="h-2.5 w-2.5 text-emerald-400" />}
                            {tx.payment_method === 'cash' && <Banknote className="h-2.5 w-2.5 text-amber-400" />}
                            {tx.payment_method.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={cn(
                          'text-xs sm:text-sm font-bold font-mono whitespace-nowrap',
                          isIncome ? 'text-emerald-400' : 'text-slate-100'
                        )}
                      >
                        {isIncome ? '+ ' : '- '}
                        {formatCurrency(Number(tx.amount))}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-white/[0.08] bg-[#0e1422] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-400 flex items-center justify-between sm:justify-start gap-2">
            <span>
              <strong className="text-white">{selectedKeys.length}</strong> selecionada(s)
            </span>
            {selectedKeys.length > 0 && (
              <span
                className={cn(
                  'font-mono font-bold whitespace-nowrap',
                  selectedNetAmount >= 0 ? 'text-emerald-400' : 'text-slate-200'
                )}
              >
                {selectedNetAmount >= 0 ? '+ ' : '- '}
                {formatCurrency(Math.abs(selectedNetAmount))}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-3.5 text-xs font-semibold border-white/[0.1] bg-white/[0.03] text-slate-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={selectedKeys.length === 0 || isSubmitting}
              className="h-9 px-4 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-black whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Lançando...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Lançar ({selectedKeys.length})</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
