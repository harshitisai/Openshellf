CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  logo_url text NOT NULL DEFAULT '',
  founded_year integer,
  headquarters text NOT NULL DEFAULT '',
  industry text NOT NULL DEFAULT '',
  stage text,
  website text NOT NULL DEFAULT '',
  founders jsonb NOT NULL DEFAULT '[]'::jsonb,
  what_it_does text NOT NULL DEFAULT '',
  customers text NOT NULL DEFAULT '',
  revenue_model text NOT NULL DEFAULT '',
  products jsonb NOT NULL DEFAULT '[]'::jsonb,
  funding_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  investors jsonb NOT NULL DEFAULT '[]'::jsonb,
  revenue_info text NOT NULL DEFAULT '',
  revenue_source_url text NOT NULL DEFAULT '',
  acquisitions jsonb NOT NULL DEFAULT '[]'::jsonb,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  competitors jsonb NOT NULL DEFAULT '[]'::jsonb,
  advantages jsonb NOT NULL DEFAULT '[]'::jsonb,
  positioning text NOT NULL DEFAULT '',
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  weaknesses jsonb NOT NULL DEFAULT '[]'::jsonb,
  risks jsonb NOT NULL DEFAULT '[]'::jsonb,
  opportunities jsonb NOT NULL DEFAULT '[]'::jsonb,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_researched_on date,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companies_revenue_needs_source
    CHECK (btrim(revenue_info) = '' OR btrim(revenue_source_url) <> '')
);

GRANT SELECT ON public.companies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT ALL ON public.companies TO service_role;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors can read published companies" ON public.companies
  FOR SELECT TO anon USING (is_published = true);

CREATE POLICY "Signed-in users read published, admins read all" ON public.companies
  FOR SELECT TO authenticated
  USING (is_published = true OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins can add companies" ON public.companies
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins can edit companies" ON public.companies
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins can delete companies" ON public.companies
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER companies_set_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.companies (slug, name, industry) VALUES
  ('boat', 'boAt', 'Consumer Electronics / Audio'),
  ('cred', 'CRED', 'Fintech'),
  ('meesho', 'Meesho', 'E-commerce'),
  ('duolingo', 'Duolingo', 'EdTech / Consumer Apps'),
  ('zerodha', 'Zerodha', 'Financial Services / Broking'),
  ('lenskart', 'Lenskart', 'Eyewear Retail'),
  ('paper-boat', 'Paper Boat', 'Beverages / FMCG'),
  ('amul', 'Amul', 'Dairy / FMCG'),
  ('netflix', 'Netflix', 'Streaming / Media'),
  ('blockbuster', 'Blockbuster', 'Media / Entertainment');