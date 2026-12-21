'use client'

import React, { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Tag,
  X,
  Check,
  Shield,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Category, CategoryType } from '@/types/finance'
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_ICON_OPTIONS,
  getCategoryIcon,
} from '@/lib/category-icons'
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from '@/actions/finance'

interface CategoriesManagerProps {
  categories: Category[]
}

type FilterType = 'all' | CategoryType

const TYPE_LABELS: Record<CategoryType, string> = {
  expense: 'Despesa',
  income: 'Receita',
  both: 'Ambos',
}

const TYPE_BADGE_CLASSES: Record<CategoryType, string> = {
  expense: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
  income: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  both: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const router = useRouter()
  const [filterType, setFilterType] = useState<FilterType>('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Form states
  const [name, setName] = useState('')
  const [type, setType] = useState<CategoryType>('expense')
  const [color, setColor] = useState(CATEGORY_COLOR_PALETTE[0])
  const [icon, setIcon] = useState('Tag')

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [isPending, startTransition] = useTransition()

  const filteredCategories = useMemo(() => {
    const list =
      filterType === 'all'
        ? categories
        : categories.filter((c) => c.type === filterType)
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [categories, filterType])

  const openCreateForm = () => {
    setFeedback(null)
    setConfirmDeleteId(null)
    setEditingCategory(null)
    setName('')
    setType('expense')
    setColor(CATEGORY_COLOR_PALETTE[0])
    setIcon('Tag')
    setIsFormOpen(true)
  }

  const openEditForm = (cat: Category) => {
    setFeedback(null)
    setConfirmDeleteId(null)
    setEditingCategory(cat)
    setName(cat.name)
    setType(cat.type)
    setColor(cat.color || CATEGORY_COLOR_PALETTE[0])
    setIcon(cat.icon || 'Tag')
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingCategory(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)

    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Informe o nome da categoria.' })
      return
    }

    startTransition(async () => {
      if (editingCategory) {
        const res = await updateCategoryAction(editingCategory.id, {
          name: name.trim(),
          type,
          color,
          icon,
        })

        if (!res.success) {
          setFeedback({ type: 'error', message: res.error })
          return
        }

        setFeedback({
          type: 'success',
          message:
            editingCategory.name !== res.category.name
              ? `Categoria atualizada para "${res.category.name}" e aplicada nos lançamentos existentes.`
              : `Categoria "${res.category.name}" atualizada.`,
        })
        closeForm()
        router.refresh()
        return
      }

      const res = await createCategoryAction({
        name: name.trim(),
        type,
        color,
        icon,
      })

      if (!res.success) {
        setFeedback({ type: 'error', message: res.error })
        return
      }

      setFeedback({
        type: 'success',
        message: `Categoria "${res.category.name}" criada com sucesso!`,
      })
      closeForm()
      router.refresh()
    })
  }

  const handleDelete = (cat: Category) => {
    setFeedback(null)
    startTransition(async () => {
      const res = await deleteCategoryAction(cat.id)
      if (!res.success) {
        setFeedback({ type: 'error', message: res.error })
        setConfirmDeleteId(null)
        return
      }

      setConfirmDeleteId(null)
      setFeedback({
        type: 'success',
        message: `Categoria "${cat.name}" excluída. Eventuais lançamentos foram movidos para "Outros".`,
      })
      router.refresh()
    })
  }

  const isEditingFallback =
    Boolean(editingCategory) &&
    editingCategory?.name.trim().toLowerCase() === 'outros'

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          )}
          <span className="leading-relaxed">{feedback.message}</span>
        </div>
      )}

      {/* Barra superior: filtros + botão nova categoria */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 min-w-0">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'expense', label: 'Despesas' },
              { id: 'income', label: 'Receitas' },
              { id: 'both', label: 'Ambos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                filterType === tab.id
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                  : 'bg-[#111726] border-white/[0.08] text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isFormOpen && (
          <Button
            type="button"
            onClick={openCreateForm}
            className="h-8 px-3 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs rounded-lg whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>Nova</span>
          </Button>
        )}
      </div>

      {/* Formulário inline de Criação / Edição */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-3.5 rounded-xl bg-[#111726] border border-emerald-500/30 space-y-3.5 animate-in fade-in"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                style={{ backgroundColor: `${color}22`, color }}
              >
                {React.createElement(getCategoryIcon(icon), { className: 'h-3.5 w-3.5' })}
              </div>
              <span className="text-xs font-bold text-white truncate">
                {editingCategory
                  ? `Editar "${editingCategory.name}"`
                  : 'Nova Categoria'}
              </span>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="h-7 w-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center shrink-0 cursor-pointer"
              title="Cancelar"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Nome */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 block">
              Nome da Categoria
            </label>
            <input
              type="text"
              required
              maxLength={40}
              disabled={isEditingFallback}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Mercado, Pets, Viagem..."
              className="w-full h-9 px-3 bg-[#090d15] border border-white/10 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 disabled:opacity-60 disabled:cursor-not-allowed"
            />
            {isEditingFallback && (
              <p className="text-[10px] text-slate-400">
                O nome &quot;Outros&quot; é fixo por ser o destino padrão do sistema, mas você pode alterar cor e ícone.
              </p>
            )}
          </div>

          {/* Tipo */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300 block">
              Tipo
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['expense', 'income', 'both'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`h-9 px-2 rounded-xl text-xs font-medium border whitespace-nowrap transition-all cursor-pointer ${
                    type === t
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-semibold'
                      : 'bg-[#090d15] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Cor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Cor</span>
              <span className="font-mono text-slate-400 uppercase">{color}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_COLOR_PALETTE.map((hex) => {
                const isSelected = color.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    className={`h-7 w-7 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-white scale-105'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 text-black stroke-[3]" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Ícone */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-300 block">
              Ícone
            </span>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-36 overflow-y-auto p-1.5 rounded-xl bg-[#090d15] border border-white/[0.08]">
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const IconComp = opt.icon
                const isSelected = icon === opt.name
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setIcon(opt.name)}
                    title={opt.label}
                    className={`h-8 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white/[0.12] border-emerald-400/70'
                        : 'bg-transparent border-transparent hover:bg-white/[0.05]'
                    }`}
                    style={{ color: isSelected ? color : '#94a3b8' }}
                  >
                    <IconComp className="h-4 w-4" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Ações do formulário */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={closeForm}
              disabled={isPending}
              className="h-9 flex-1 border-white/10 text-slate-300 hover:text-white text-xs rounded-xl whitespace-nowrap"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="h-9 flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs rounded-xl whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-black" />
                  <span>Salvando...</span>
                </>
              ) : (
                <span>{editingCategory ? 'Salvar Alterações' : 'Criar Categoria'}</span>
              )}
            </Button>
          </div>
        </form>
      )}

      {/* Lista de Categorias */}
      <div className="space-y-1.5 max-h-[46vh] overflow-y-auto pr-0.5">
        {filteredCategories.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
            <Tag className="h-6 w-6 mx-auto mb-2 opacity-40" />
            Nenhuma categoria encontrada para este filtro.
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const IconComp = getCategoryIcon(cat.icon)
            const catColor = cat.color || '#10b981'
            const isFallback = cat.name.trim().toLowerCase() === 'outros'
            const isConfirmingDelete = confirmDeleteId === cat.id

            return (
              <div
                key={cat.id}
                className="p-2.5 rounded-xl bg-[#111726]/80 border border-white/[0.07] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border border-white/[0.08]"
                      style={{
                        backgroundColor: `${catColor}20`,
                        color: catColor,
                      }}
                    >
                      <IconComp className="h-4 w-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-semibold text-white truncate">
                          {cat.name}
                        </span>
                        {isFallback && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-white/[0.06] text-slate-300 whitespace-nowrap shrink-0"
                            title="Categoria padrão para realocação"
                          >
                            <Shield className="h-2.5 w-2.5 text-slate-400" />
                            Padrão
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium border whitespace-nowrap ${
                          TYPE_BADGE_CLASSES[cat.type]
                        }`}
                      >
                        {TYPE_LABELS[cat.type]}
                      </span>
                    </div>
                  </div>

                  {/* Ações sempre visíveis para touch mobile */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(cat)}
                      disabled={isPending}
                      className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.06] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      title={`Editar ${cat.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {!isFallback && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(isConfirmingDelete ? null : cat.id)
                        }
                        disabled={isPending}
                        className="h-8 w-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        title={`Excluir ${cat.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Confirmação inline de exclusão */}
                {isConfirmingDelete && (
                  <div className="pt-2 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <span className="text-rose-300">
                      Excluir &quot;{cat.name}&quot;? Lançamentos irão para &quot;Outros&quot;.
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isPending}
                        className="h-7 px-2.5 rounded-lg bg-white/[0.06] text-slate-300 hover:text-white font-medium whitespace-nowrap cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        disabled={isPending}
                        className="h-7 px-2.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold whitespace-nowrap flex items-center gap-1 cursor-pointer"
                      >
                        {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                        <span>Excluir</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
