-- ============================================================
-- IziBooster - Migration 003 : Catalogue de démonstration initial
-- ============================================================

INSERT INTO public.smm_providers (id, name, api_url, api_key, balance, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'IziBooster Primary SMM',
  'https://justanotherpanel.com/api/v2',
  'REPLACE_WITH_PROVIDER_API_KEY',
  0.00,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (
  id, provider_id, provider_service_id, platform, category, name, description,
  cost_rate, sale_rate_xof, sale_rate_usd, min_quantity, max_quantity,
  refill_available, average_speed, link_regex, is_active
)
VALUES
  (
    '10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    '101', 'tiktok', 'Followers', 'TikTok Followers Haute Qualité [Garantie 30J]',
    'Abonnés TikTok profils actifs avec réapprovisionnement automatique 30 jours.',
    0.85, 1800, 3.00, 50, 100000, TRUE, '15-30 min',
    '^https?:\/\/(www\.|vm\.)?tiktok\.com\/@?[A-Za-z0-9._-]+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    '102', 'tiktok', 'Views', 'TikTok Vues Ultra Rapides [Instantané]',
    'Vues organiques rapides pour propulser vos vidéos dans Pour Toi.',
    0.05, 150, 0.25, 500, 1000000, FALSE, '2-5 min',
    '^https?:\/\/(www\.|vm\.|vt\.)?tiktok\.com\/.+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000001',
    '103', 'tiktok', 'Likes', 'TikTok Likes Vidéo Réels',
    'Mentions J''aime stables et naturelles sur vos publications TikTok.',
    0.25, 600, 1.00, 50, 100000, TRUE, '5-15 min',
    '^https?:\/\/(www\.|vm\.|vt\.)?tiktok\.com\/.+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000001',
    '201', 'instagram', 'Followers', 'Instagram Followers Premium [Garantie 60J]',
    'Abonnés Instagram haute rétention avec garantie Refill 60 jours.',
    0.90, 1950, 3.25, 50, 100000, TRUE, '10-25 min',
    '^https?:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    '00000000-0000-0000-0000-000000000001',
    '202', 'instagram', 'Likes', 'Instagram Likes Reels & Posts',
    'Likes instantanés pour améliorer la portée de vos Reels et publications.',
    0.20, 450, 0.75, 50, 50000, FALSE, '2-10 min',
    '^https?:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    '00000000-0000-0000-0000-000000000001',
    '301', 'facebook', 'Followers', 'Facebook Abonnés Page & Profil',
    'Augmentez la crédibilité de votre page Facebook business en Afrique de l''Ouest.',
    0.75, 1600, 2.70, 100, 100000, TRUE, '30-60 min',
    '^https?:\/\/(www\.|m\.|web\.)?facebook\.com\/.+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000007',
    '00000000-0000-0000-0000-000000000001',
    '401', 'youtube', 'Views', 'YouTube Vues Haute Rétention',
    'Vues YouTube stables pour monétisation et référencement vidéo.',
    1.10, 2200, 3.60, 100, 200000, TRUE, '1-3 heures',
    '^https?:\/\/(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-000000000001',
    '501', 'telegram', 'Members', 'Telegram Membres Canal & Groupe',
    'Membres fiables pour vos canaux Telegram communautaires et crypto/business.',
    0.80, 1750, 2.90, 50, 50000, TRUE, '10-20 min',
    '^https?:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_+]+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000009',
    '00000000-0000-0000-0000-000000000001',
    '601', 'whatsapp', 'Followers', 'WhatsApp Abonnés Chaîne',
    'Abonnés pour développer rapidement votre chaîne WhatsApp professionnelle.',
    1.50, 3200, 5.30, 50, 50000, TRUE, '30-90 min',
    '^https?:\/\/whatsapp\.com\/channel\/[A-Za-z0-9_-]+', TRUE
  ),
  (
    '10000000-0000-0000-0000-000000000010',
    '00000000-0000-0000-0000-000000000001',
    '701', 'x', 'Followers', 'X (Twitter) Followers Profil',
    'Abonnés X pour renforcer l''autorité de votre compte.',
    1.20, 2500, 4.10, 50, 50000, TRUE, '20-45 min',
    '^https?:\/\/(www\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]+', TRUE
  )
ON CONFLICT (id) DO NOTHING;
