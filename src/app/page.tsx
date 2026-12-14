import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentBillingCycle } from '@/lib/billing'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import {
  Transaction,
  Category,
  Receivable,
  InformalDebt,
  ForecastItem,
} from '@/types/finance'

export default async function DashboardPage() {
  const supabase = await createClient()

  // 0. Verificar Usuário Autenticado
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const closingDay = Number(user.user_metadata?.closing_day) || 4
  const billingCycle = getCurrentBillingCycle(new Date(), closingDay)

  // 1. Buscar todos os dados do painel em paralelo (elimina waterfall de 6 queries sequenciais)
  const [
    { data: balanceRows },
    { data: txRows },
    { data: forecastRows },
    { data: debtRows },
    { data: recRows },
    { data: categoryRows },
  ] = await Promise.all([
    supabase
      .from('account_balances')
      .select('current_balance')
      .eq('user_id', user.id)
      .eq('account_type', 'checking')
      .limit(1),
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('forecast_items')
      .select('*')
      .eq('user_id', user.id)
      .order('amount', { ascending: false }),
    supabase
      .from('informal_debts')
      .select('*')
      .eq('user_id', user.id)
      .order('total_amount', { ascending: false }),
    supabase
      .from('receivables')
      .select('*')
      .eq('user_id', user.id)
      .order('billing_cycle', { ascending: true }),
    supabase
      .from('categories')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${user.id}`)
      .order('name', { ascending: true }),
  ])

  let checkingBalance = 0
  if (balanceRows && balanceRows.length > 0) {
    checkingBalance = Number(balanceRows[0].current_balance)
  } else {
    // Auto-provisionamento de segurança para novos usuários
    await supabase.from('account_balances').insert({
      user_id: user.id,
      account_name: 'Conta Corrente / Pix',
      account_type: 'checking',
      initial_balance: 0.0,
      current_balance: 0.0,
    })
  }

  const allTransactions = (txRows || []) as Transaction[]
  const allForecastItems = (forecastRows || []) as ForecastItem[]
  const debts = (debtRows || []) as InformalDebt[]
  const totalRemainingDebts = debts.reduce(
    (acc, curr) => acc + (Number(curr.total_amount) - Number(curr.paid_amount)),
    0
  )
  const allReceivables = (recRows || []) as Receivable[]
  const categories = (categoryRows || []) as Category[]

  const currentUser = {
    id: user.id,
    email: user.email || '',
    fullName:
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      user.email?.split('@')[0] ||
      'Usuário',
    avatarUrl: (user.user_metadata?.avatar_url as string) || null,
    closingDay,
  }

  return (
    <DashboardShell
      initialData={{
        checkingBalance,
        billingCycle,
        informalDebts: {
          totalRemaining: totalRemainingDebts,
          items: debts,
        },
        allReceivables,
        allForecastItems,
        transactions: allTransactions,
        categories,
        currentUser,
      }}
    />
  )
}
