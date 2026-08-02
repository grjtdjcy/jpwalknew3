-- 修复 RLS 策略：FOR ALL USING 在 Supabase 中对 INSERT 不生效
-- 改为分别声明 SELECT/INSERT/UPDATE/DELETE 策略

-- 1. 先删除旧的策略
DROP POLICY IF EXISTS "Users can manage own favorites" ON public.favorites;
DROP POLICY IF EXISTS "Users can manage own folders" ON public.folders;
DROP POLICY IF EXISTS "Users can manage own settings" ON public.user_settings;

-- 2. favorites 表：分操作声明
CREATE POLICY "Users can select own favorites" 
  ON public.favorites FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own favorites" 
  ON public.favorites FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own favorites" 
  ON public.favorites FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own favorites" 
  ON public.favorites FOR DELETE 
  USING (auth.uid() = user_id);

-- 3. folders 表：分操作声明
CREATE POLICY "Users can select own folders" 
  ON public.folders FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own folders" 
  ON public.folders FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own folders" 
  ON public.folders FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own folders" 
  ON public.folders FOR DELETE 
  USING (auth.uid() = user_id);

-- 4. user_settings 表：分操作声明
CREATE POLICY "Users can select own settings" 
  ON public.user_settings FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" 
  ON public.user_settings FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" 
  ON public.user_settings FOR UPDATE 
  USING (auth.uid() = user_id);
