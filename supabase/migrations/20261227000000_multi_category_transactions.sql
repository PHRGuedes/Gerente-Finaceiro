-- Migration: 20261227000000_multi_category_transactions.sql
-- Description: Suporta múltiplas categorias por lançamento (categories TEXT[]), cria categoria "Jennifer" e associa como 2ª categoria nos itens correspondentes.

-- 1. Adicionar coluna categories (array ordenado: índice 1 = principal, índice 2+ = secundárias)
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS categories TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

-- 2. Backfill dos lançamentos existentes que ainda estão com array vazio
UPDATE public.transactions
SET categories = ARRAY[category]
WHERE categories = '{}'::TEXT[];

-- 3. Índice GIN para consultas por qualquer categoria associada
CREATE INDEX IF NOT EXISTS idx_transactions_categories_gin
  ON public.transactions USING GIN (categories);

-- 4. Criar a categoria "Jennifer" para o usuário ypedrow624@gmail.com (caso ainda não exista)
INSERT INTO public.categories (user_id, name, type, icon, color, is_default)
SELECT
  '351e7a5a-57cd-4380-b101-9d1b83b9eeac'::UUID,
  'Jennifer',
  'expense',
  'Heart',
  '#f43f5e',
  FALSE
WHERE NOT EXISTS (
  SELECT 1
  FROM public.categories
  WHERE user_id = '351e7a5a-57cd-4380-b101-9d1b83b9eeac'::UUID
    AND lower(name) = 'jennifer'
);

-- 5. Associar "Jennifer" como segunda categoria em todos os lançamentos com Jennifer/Jeniffer/Jenni na descrição
UPDATE public.transactions
SET categories = CASE
  WHEN 'Jennifer' = ANY(categories) THEN categories
  WHEN cardinality(categories) = 0 THEN ARRAY[category, 'Jennifer']
  ELSE categories || ARRAY['Jennifer']
END
WHERE user_id = '351e7a5a-57cd-4380-b101-9d1b83b9eeac'::UUID
  AND (
    description ILIKE '%jennifer%'
    OR description ILIKE '%jeniffer%'
    OR description ILIKE '%jenni%'
  );
