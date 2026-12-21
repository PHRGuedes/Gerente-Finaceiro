-- Migration: 20261221000000_user_categories_isolation.sql
-- Description: Garante categorias isoladas por usuário (cada usuário recebe sua própria cópia das categorias padrão e pode editar/excluir livremente)

-- 1. Índice único case-insensitive por usuário para evitar categorias duplicadas
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_user_lower_name
  ON public.categories (user_id, lower(name))
  WHERE user_id IS NOT NULL;

-- 2. Backfill: clonar categorias padrão (user_id IS NULL) para usuários existentes que ainda não possuem categorias próprias
INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
SELECT
  u.id,
  tmpl.name,
  tmpl.type,
  tmpl.icon,
  tmpl.color,
  tmpl.is_default
FROM auth.users u
CROSS JOIN public.categories tmpl
WHERE tmpl.user_id IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.categories existing
    WHERE existing.user_id = u.id
  )
ON CONFLICT DO NOTHING;

-- 3. Atualizar trigger de criação de usuário para provisionar também as categorias padrão do novo usuário
CREATE OR REPLACE FUNCTION public.handle_new_user_finance_setup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.account_balances (user_id, account_name, account_type, initial_balance, current_balance)
  VALUES
    (NEW.id, 'Conta Corrente / Pix', 'checking', 0.00, 0.00),
    (NEW.id, 'Dinheiro em Espécie', 'cash', 0.00, 0.00),
    (NEW.id, 'Reserva de Emergência', 'savings', 0.00, 0.00);

  INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
  SELECT
    NEW.id,
    tmpl.name,
    tmpl.type,
    tmpl.icon,
    tmpl.color,
    tmpl.is_default
  FROM public.categories tmpl
  WHERE tmpl.user_id IS NULL;

  RETURN NEW;
END;
$$;

-- 4. Normalizar políticas RLS em public.categories (sem duplicatas e com WITH CHECK completo)
DROP POLICY IF EXISTS "Categories select policy" ON public.categories;
DROP POLICY IF EXISTS "Categories insert policy" ON public.categories;
DROP POLICY IF EXISTS "Categories update policy" ON public.categories;
DROP POLICY IF EXISTS "Categories delete policy" ON public.categories;
DROP POLICY IF EXISTS "categories_policy_select" ON public.categories;
DROP POLICY IF EXISTS "categories_policy_insert" ON public.categories;
DROP POLICY IF EXISTS "categories_policy_update" ON public.categories;
DROP POLICY IF EXISTS "categories_policy_delete" ON public.categories;

CREATE POLICY "Categories select policy"
  ON public.categories
  FOR SELECT
  TO authenticated
  USING (user_id IS NULL OR (select auth.uid()) = user_id);

CREATE POLICY "Categories insert policy"
  ON public.categories
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Categories update policy"
  ON public.categories
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Categories delete policy"
  ON public.categories
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);
