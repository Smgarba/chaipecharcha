import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  IconButton,
  Button,
  Link,
  Divider,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Coffee,
  Instagram,
  MessageCircle,
  Globe,
  FileText,
  Clock,
  Bike,
  Gift,
  Copy,
  Check,
  ArrowRight,
} from 'lucide-react';
import { erpApi } from '../services/api';

const FOOTER_THEME = {
  surface: '#FFFFFF',
  warmSurface: '#FFF7ED',
  border: '#EAD7C0',
  primary: '#9A3412',
  primaryHover: '#7C2D12',
  secondary: '#D97706',
  secondaryHover: '#B45309',
  ink: '#29150A',
  inkMuted: '#6F4E37',
};

const CUSTOMER_PROFILE_STORAGE_KEY = 'ck_customer_profile_v1';

function normalizeHref(url, fallback = '/') {
  const value = String(url || '').trim();
  if (!value) return fallback;
  if (value.startsWith('/') || /^https?:\/\//i.test(value)) {
    return value;
  }
  return `https://${value}`;
}

function sanitizePhone10(phone = '') {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

export default function StoreFooter({
  onOpenPolicy,
  onOpenRefer,
  customerPhone = '',
  customerName = '',
  instagramUrl = 'https://www.instagram.com/',
  whatsappUrl = 'https://wa.me/916263615262',
  websiteUrl = '/',
  deliveryPartnerUrl = '/delivery-partner',
}) {
  const [referralCode, setReferralCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const safeInstagram = normalizeHref(instagramUrl, 'https://www.instagram.com/');
  const safeWhatsapp = normalizeHref(whatsappUrl, 'https://wa.me/916263615262');
  const safeWebsite = normalizeHref(websiteUrl, '/');
  const safeDeliveryPartner = normalizeHref(deliveryPartnerUrl, '/delivery-partner');
  const isExternalPartner = /^https?:\/\//i.test(safeDeliveryPartner);

  useEffect(() => {
    let active = true;

    const loadCode = async () => {
      let cleanPhone = sanitizePhone10(customerPhone);
      let resolvedName = String(customerName || '').trim();

      if (cleanPhone.length !== 10) {
        try {
          const saved = JSON.parse(localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY) || '{}');
          cleanPhone = sanitizePhone10(saved?.phone || '');
          if (!resolvedName) resolvedName = String(saved?.name || '').trim();
        } catch {
          // ignore storage read errors
        }
      }

      if (cleanPhone.length !== 10) {
        if (active) setReferralCode('');
        return;
      }

      try {
        const res = await erpApi.getReferralSummary(cleanPhone, resolvedName);
        if (active && res?.referral?.referralCode) {
          setReferralCode(res.referral.referralCode);
        }
      } catch {
        // Silent fail so footer stays clean
      }
    };

    loadCode();
    window.addEventListener('ck:profile-updated', loadCode);
    return () => {
      active = false;
      window.removeEventListener('ck:profile-updated', loadCode);
    };
  }, [customerPhone, customerName]);

  const handleCopyCode = async (e) => {
    e.stopPropagation();
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
    } catch {
      const el = document.createElement('textarea');
      el.value = referralCode;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handlePolicyClick = (e) => {
    if (onOpenPolicy) {
      e.preventDefault();
      onOpenPolicy();
    }
  };

  const handleReferClick = (e) => {
    if (onOpenRefer) {
      e.preventDefault();
      onOpenRefer();
      return;
    }
    // Agar kisi dusre page se click ho jahan modal prop nahi hai, toh storefront par Refer & Earn open kare
    e.preventDefault();
    window.location.href = '/?openRefer=1';
  };

  return (
    <Box component="footer" sx={{ mt: 4, pb: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: 3.5,
          bgcolor: FOOTER_THEME.surface,
          border: `1px solid ${FOOTER_THEME.border}`,
        }}
      >
        {/* Dedicated Refer & Earn Strip inside Footer */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.75, sm: 2.25 },
            mb: 2.5,
            borderRadius: 3,
            background: 'linear-gradient(120deg, #FFF7ED 0%, #FEF3C7 100%)',
            border: `1.5px dashed ${FOOTER_THEME.secondary}`,
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={1.5}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Gift size={18} color={FOOTER_THEME.primary} />
                <Typography variant="subtitle2" fontWeight={900} sx={{ color: FOOTER_THEME.ink }}>
                  Refer &amp; Earn — Aapko 1 Free Chai + ₹40 OFF &amp; Friend ko ₹10 OFF!
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ color: FOOTER_THEME.inkMuted, display: 'block', mt: 0.4 }}>
                Apna referral code share karein. Friend ko pehle order par ₹10 OFF milega aur 2
                friends ke order hote hi aapke coupon section me reward add ho jayega.
              </Typography>
            </Box>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
              sx={{ flexShrink: 0 }}
            >
              {referralCode ? (
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.5}
                  sx={{
                    px: 1.25,
                    py: 0.4,
                    borderRadius: 2,
                    bgcolor: '#FFFFFF',
                    border: `1px solid ${FOOTER_THEME.border}`,
                  }}
                >
                  <Typography variant="caption" sx={{ color: FOOTER_THEME.inkMuted, fontWeight: 700 }}>
                    Code:
                  </Typography>
                  <Chip
                    size="small"
                    label={referralCode}
                    sx={{
                      height: 24,
                      fontWeight: 900,
                      letterSpacing: 0.6,
                      bgcolor: FOOTER_THEME.warmSurface,
                      color: FOOTER_THEME.primary,
                    }}
                  />
                  <Tooltip title={copiedCode ? 'Copied!' : 'Copy Referral Code'}>
                    <IconButton
                      size="small"
                      onClick={handleCopyCode}
                      aria-label="Copy referral code"
                      sx={{ color: copiedCode ? '#15803D' : FOOTER_THEME.primary }}
                    >
                      {copiedCode ? <Check size={15} /> : <Copy size={15} />}
                    </IconButton>
                  </Tooltip>
                </Stack>
              ) : null}

              <Button
                size="small"
                variant="contained"
                onClick={handleReferClick}
                endIcon={<ArrowRight size={15} />}
                sx={{
                  background: `linear-gradient(135deg, ${FOOTER_THEME.primary} 0%, ${FOOTER_THEME.secondary} 100%)`,
                  color: '#FFFDF9',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  borderRadius: 2,
                  px: 2,
                  py: 0.85,
                  textTransform: 'none',
                  boxShadow: '0 4px 12px rgba(154, 52, 18, 0.2)',
                  '&:hover': {
                    background: `linear-gradient(135deg, ${FOOTER_THEME.primaryHover} 0%, ${FOOTER_THEME.secondaryHover} 100%)`,
                  },
                }}
              >
                {referralCode ? 'Share & Track Rewards' : 'Get My Refer Code'}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* Main Footer Content */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', md: 'center' }}
          spacing={2.5}
        >
          {/* Brand & Indore Late-Night Info */}
          <Box sx={{ maxWidth: 460 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 2,
                  bgcolor: FOOTER_THEME.warmSurface,
                  border: `1px solid ${FOOTER_THEME.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: FOOTER_THEME.primary,
                }}
              >
                <Coffee size={17} />
              </Box>
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: FOOTER_THEME.ink }}>
                Indori Tea Night
              </Typography>
            </Stack>

            <Typography
              variant="caption"
              sx={{ color: FOOTER_THEME.inkMuted, display: 'block', mt: 0.75, lineHeight: 1.5 }}
            >
              Kulhad chai, bun maska &amp; late-night snacks in Indore (Vijay Nagar, Palasia, Geeta
              Bhawan, LIG).
            </Typography>

            <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.75 }}>
              <Clock size={13} color={FOOTER_THEME.primary} />
              <Typography variant="caption" sx={{ color: FOOTER_THEME.primary, fontWeight: 700 }}>
                Open Nightly: 10:30 PM – 3:30 AM • Min Order ₹120
              </Typography>
            </Stack>
          </Box>

          {/* Delivery Partner CTA, Policy Link & Social Icons */}
          <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
            <Button
              size="small"
              variant="outlined"
              component="a"
              href={safeDeliveryPartner}
              target={isExternalPartner ? '_blank' : undefined}
              rel={isExternalPartner ? 'noopener noreferrer' : undefined}
              startIcon={<Bike size={15} />}
              sx={{
                borderColor: FOOTER_THEME.primary,
                color: FOOTER_THEME.primary,
                fontWeight: 800,
                fontSize: '0.8rem',
                borderRadius: 2,
                textTransform: 'none',
                '&:hover': {
                  bgcolor: FOOTER_THEME.warmSurface,
                  borderColor: FOOTER_THEME.primaryHover,
                },
              }}
            >
              Become an ITN Delivery Partner
            </Button>

            <Link
              href="/refund-policy"
              onClick={handlePolicyClick}
              underline="hover"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.6,
                px: 1.4,
                py: 0.75,
                borderRadius: 2,
                bgcolor: FOOTER_THEME.warmSurface,
                border: `1px solid ${FOOTER_THEME.border}`,
                color: FOOTER_THEME.primary,
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              <FileText size={14} />
              Cancellation &amp; Refund Policy
            </Link>

            <IconButton
              size="small"
              component="a"
              href={safeInstagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              sx={{
                bgcolor: FOOTER_THEME.warmSurface,
                border: `1px solid ${FOOTER_THEME.border}`,
                color: FOOTER_THEME.ink,
                '&:hover': { bgcolor: '#FEF3C7', color: FOOTER_THEME.primary },
              }}
            >
              <Instagram size={16} />
            </IconButton>

            <IconButton
              size="small"
              component="a"
              href={safeWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              sx={{
                bgcolor: FOOTER_THEME.warmSurface,
                border: `1px solid ${FOOTER_THEME.border}`,
                color: FOOTER_THEME.ink,
                '&:hover': { bgcolor: '#FEF3C7', color: FOOTER_THEME.primary },
              }}
            >
              <MessageCircle size={16} />
            </IconButton>

            <IconButton
              size="small"
              component="a"
              href={safeWebsite}
              target={/^https?:\/\//i.test(safeWebsite) ? '_blank' : undefined}
              rel={/^https?:\/\//i.test(safeWebsite) ? 'noopener noreferrer' : undefined}
              aria-label="Storefront Home"
              sx={{
                bgcolor: FOOTER_THEME.warmSurface,
                border: `1px solid ${FOOTER_THEME.border}`,
                color: FOOTER_THEME.ink,
                '&:hover': { bgcolor: '#FEF3C7', color: FOOTER_THEME.primary },
              }}
            >
              <Globe size={16} />
            </IconButton>
          </Stack>
        </Stack>

        <Divider sx={{ my: 1.75, borderColor: FOOTER_THEME.border }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={0.5}
        >
          <Typography variant="caption" sx={{ color: FOOTER_THEME.inkMuted }}>
            © {new Date().getFullYear()} Indori Tea Night. All rights reserved.
          </Typography>
          <Typography variant="caption" sx={{ color: FOOTER_THEME.inkMuted }}>
            Late-Night Kulhad Chai &amp; Bun Maska • Indore
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}