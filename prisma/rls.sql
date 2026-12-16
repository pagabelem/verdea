-- ════════════════════════════════════════════════════════════════
-- ECO KIT – Row Level Security (à exécuter UNE FOIS dans Supabase > SQL Editor,
-- après `npx prisma db push`)
--
-- L'application accède à la base uniquement via Prisma (rôle "postgres", qui
-- contourne la RLS). On active la RLS SANS aucune politique : les rôles "anon" et
-- "authenticated" de l'API REST Supabase (PostgREST) ne peuvent alors RIEN lire
-- ni écrire. Même si la clé publique "anon" fuitait, aucune donnée n'est exposée.
-- L'isolation par ville est garantie côté serveur dans le code (voir src/lib/permissions.ts).
-- ════════════════════════════════════════════════════════════════
ALTER TABLE public.cities             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pack_types         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colors             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sizes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.president_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications      ENABLE ROW LEVEL SECURITY;

-- Vérification : toutes les lignes doivent afficher rowsecurity = true
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
