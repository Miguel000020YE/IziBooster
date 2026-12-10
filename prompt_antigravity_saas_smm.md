# Master Prompt de Cadrage & Développement pour Antigravity
> **Projet :** SaaS SMM Panel & Reseller Automatisé (Alternative moderne à Exo Booster)
> **Zone cible :** Afrique de l'Ouest (Sénégal, Côte d'Ivoire, Bénin, Togo, etc.)
> **Devises :** FCFA (XOF) & USD

---

## 1. Contexte & Vision du Produit
Tu es un architecte logiciel et développeur full-stack expert. Tu dois concevoir et développer une plateforme SaaS complète de **Social Media Marketing (SMM)** automatisée, inspirée du modèle d'Exo Booster, mais avec un niveau supérieur d'ergonomie, de performance technique et d'optimisation SEO.

### Modèle économique
- **Système de portefeuille prépayé (*Wallet*) :** L'utilisateur crédite son compte via Mobile Money (Wave, Orange Money, MTN, Moov) ou Carte/Crypto, puis passe commande en 1 clic débitant son solde.
- **Marge automatique sur API Grossiste :** Chaque commande passée est automatiquement transmise via l'API standardisée **SMM v2** à un fournisseur grossiste (ex: JustAnotherPanel, SMMKings, Peakerr, etc.). La plateforme applique un multiplicateur de marge (ex: +150% à +300%).
- **Boucle virale d'affiliation :** Tout utilisateur dispose d'un lien de parrainage lui reversant un pourcentage (ex: 5% à 10%) sur chaque recharge effectuée par ses filleuls.

---

## 2. Stack Technique Recommandée

- **Frontend & SEO :** Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons, Framer Motion.
- **PWA (Progressive Web App) :** `next-pwa` ou Serwist pour installation fluide sur mobile (icônes, manifest, mode plein écran).
- **Backend & Base de données :** Supabase (PostgreSQL, Row Level Security, Auth, Realtime, Triggers, Edge Functions/Cron).
- **Gestionnaire d'état :** Zustand ou React Query (@tanstack/react-query).
- **Passerelle de paiement :** FedaPay ou CinetPay (Webhooks sécurisés avec vérification de signature).
- **Internationalisation :** `next-intl` (Français par défaut, Anglais).

---

## 3. Schéma de Base de Données (Supabase / PostgreSQL)

Génère les migrations SQL avec RLS (*Row Level Security*) pour les tables suivantes :

```sql
-- 1. PROFILES (Extension auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE,
  full_name TEXT,
  role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'reseller')),
  balance_xof NUMERIC(12, 2) DEFAULT 0.00 CHECK (balance_xof >= 0),
  balance_usd NUMERIC(12, 2) DEFAULT 0.00 CHECK (balance_usd >= 0),
  referral_code TEXT UNIQUE NOT NULL,
  referred_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PROVIDERS (Fournisseurs d'API SMM)
CREATE TABLE smm_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  api_url TEXT NOT NULL,
  api_key TEXT NOT NULL,
  balance NUMERIC(10, 2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. SERVICES CATALOG (Catalogue de services)
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID REFERENCES smm_providers(id),
  provider_service_id TEXT NOT NULL, -- ID du service chez le grossiste
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'instagram', 'facebook', 'telegram', 'youtube', 'whatsapp', 'x')),
  category TEXT NOT NULL, -- ex: "Followers", "Likes", "Views"
  name TEXT NOT NULL,
  description TEXT,
  cost_rate NUMERIC(10, 4) NOT NULL, -- Prix d'achat pour 1 000
  sale_rate_xof NUMERIC(10, 2) NOT NULL, -- Prix de vente pour 1 000 en XOF
  sale_rate_usd NUMERIC(10, 2) NOT NULL, -- Prix de vente pour 1 000 en USD
  min_quantity INT NOT NULL DEFAULT 10,
  max_quantity INT NOT NULL DEFAULT 100000,
  refill_available BOOLEAN DEFAULT FALSE,
  average_speed TEXT, -- ex: "10-30 min"
  link_regex TEXT, -- Validation regex du lien
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ORDERS (Commandes clients)
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  service_id UUID REFERENCES services(id),
  external_order_id TEXT, -- ID retourné par le panel grossiste
  target_url TEXT NOT NULL,
  quantity INT NOT NULL,
  amount_charged NUMERIC(12, 2) NOT NULL,
  currency TEXT DEFAULT 'XOF',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'in_progress', 'completed', 'partial', 'canceled')),
  start_count INT DEFAULT 0,
  remains INT DEFAULT 0,
  refill_status TEXT DEFAULT 'none' CHECK (refill_status IN ('none', 'requested', 'refilled', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TRANSACTIONS (Recharges et Débits du Wallet)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deposit', 'order_payment', 'refund', 'referral_commission')),
  amount NUMERIC(12, 2) NOT NULL,
  currency TEXT DEFAULT 'XOF',
  payment_method TEXT, -- 'wave', 'orange_money', 'mtn_momo', 'card', 'crypto'
  payment_gateway TEXT, -- 'fedapay', 'cinetpay'
  gateway_reference TEXT UNIQUE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SUPPORT TICKETS
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  order_ids TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  attachment_url TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 4. Intégrations Clés & Logique Métier

### A. Passerelle de Paiement Mobile Money (Exemple FedaPay / CinetPay)
1. **Création d'une transaction de recharge :**
   - L'utilisateur choisit un montant (ex: 2 000 FCFA, 5 000 FCFA, 10 000 FCFA).
   - Appel API serveur pour générer une session de paiement avec le webhook URL de l'app.
2. **Webhook Sécurisé (`/api/webhooks/payment`) :**
   - Validation stricte de la signature cryptographique du webhook.
   - En cas d'événement `transaction.approved` :
     - Vérifier l'unicité de `gateway_reference` (idempotence).
     - Mettre à jour le statut de la transaction en `completed`.
     - Créditer atomiquement `profiles.balance_xof`.
     - Calculer et verser la commission d'affiliation au parrain si applicable.

### B. Moteur de Routage SMM (Standard SMM API v2)
Créer un service serveur `SmmClient` :
- `addOrder(serviceId, link, quantity)` :
  - `POST` avec `action: 'add'`, `service`, `link`, `quantity`.
  - Récupère l'ID externe et le stocke dans `orders.external_order_id`.
- `getOrderStatus(externalOrderId)` :
  - `POST` avec `action: 'status'`, `order: externalOrderId`.
  - Met à jour le statut, le `start_count` et les `remains`.
- `requestRefill(externalOrderId)` :
  - `POST` avec `action: 'refill'`, `order: externalOrderId`.
- **Politique de remboursement automatique :** Si une commande passe en `canceled` ou `partial`, un trigger ou job cron calcule le montant non livré et le réinjecte automatiquement dans `profiles.balance_xof`.

---

## 5. Parcours Utilisateur & Interface (UX/UI)

### 1. Tunnel d'achat express (Guest Friendly)
- L'utilisateur peut configurer sa commande sur la page d'accueil sans être connecté :
  - Étape 1 : Choix de la plateforme (icônes TikTok, Instagram, etc.).
  - Étape 2 : Choix du service (ex: Followers Haute Qualité).
  - Étape 3 : Champ lien avec validation regex dynamique (alerte si format invalide) + bouton "Coller".
  - Étape 4 : Curseur de quantité avec estimation du prix en direct en FCFA.
- Au clic sur "Commander" : si l'utilisateur n'est pas connecté, l'état de la commande est persisté dans `sessionStorage`, une modale d'inscription express (Nom + Email ou Google en 20s) s'ouvre, puis la commande est validée dès l'inscription.

### 2. Tableau de bord & Suivi en Direct
- Vue portefeuille avec bouton "Recharger" en évidence (logos Wave, Orange Money, MTN).
- Historique des commandes avec badges de statut colorés, barre de progression visuelle et bouton "Recharger (Refill)" disponible sous condition.

### 3. SEO Programmatique (Levier anti-Exo Booster)
- Génération de pages dynamiques avec métadonnées optimisées :
  - `/services/[platform]/[service-slug]` (ex: `/services/tiktok/acheter-followers-tiktok`).
  - Intégration de balises canoniques, OpenGraph, BreadcrumbList et FAQPage Schema (JSON-LD) sur chaque page pour un classement immédiat sur Google.

---

## 6. Instructions d'Exécution pour Antigravity
Développe cette application de manière incrémentale en suivant ces phases :
1. **Initialisation :** Setup Next.js 14 (App Router), Tailwind CSS, shadcn/ui et configuration du client Supabase.
2. **Base de données & Auth :** Déploiement des tables SQL ci-dessus avec RLS et mise en place de l'authentification Supabase.
3. **Moteur Wallet & Webhook :** Création du flux de dépôt d'argent et du webhook de paiement avec mise à jour transactionnelle du solde.
4. **Service SMM Client :** Implémentation du client API SMM v2 pour transmettre les commandes réelles et synchroniser les statuts.
5. **Composants UI du tunnel de commande :** Sélecteur de plateforme, calculatrice de prix, barre de statut.
6. **Optimisation PWA & Pages SEO :** Fichier manifest, service worker et templates de pages SEO pré-rendues.
