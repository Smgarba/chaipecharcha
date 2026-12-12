import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Stack,
  Paper,
  Button,
  TextField,
  Chip,
  Divider,
  LinearProgress,
  Alert,
  IconButton,
  InputAdornment,
  CircularProgress,
} from '@mui/material';
import {
  Gift,
  Copy,
  Check,
  MessageCircle,
  Instagram,
  Sparkles,
  Users,
  Ticket,
  ArrowRight,
  X,
  Coffee,
  Tag,
} from 'lucide-react';
import { erpApi, socket } from '../services/api';

const CHAI_THEME = {
  bgCanvas: '#FDF8F2',
  surface: '#FFFFFF',
  surfaceWarm: '#FFF7ED',
  border: '#EAD7C0',
  primary: '#9A3412',
  primaryHover: '#7C2D12',
  secondary: '#D97706',
  ink: '#29150A',
  inkMuted: '#6F4E37',
};

const CUSTOMER_PROFILE_STORAGE_KEY = 'ck_customer_profile_v1';

function sanitizePhone10(phone = '') {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

async function copyTextSafe(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  }
}

export default function ReferAndEarnPage({
  customerPhone = '',
  customerName = '',
  onClose,
  onApplyCoupon,
  onSaveCustomerPhone,
}) {
  const [phoneInput, setPhoneInput] = useState(() => sanitizePhone10(customerPhone));
  const [nameInput, setNameInput] = useState(() => String(customerName || '').trim());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [referralData, setReferralData] = useState(null);
  const [myCoupons, setMyCoupons] = useState([]);
  const [copiedType, setCopiedType] = useState('');

  useEffect(() => {
    if (sanitizePhone10(customerPhone).length === 10) {
      setPhoneInput(sanitizePhone10(customerPhone));
    }
    if (customerName) {
      setNameInput(String(customerName).trim());
    }
  }, [customerPhone, customerName]);

  useEffect(() => {
    if (phoneInput.length === 10) return;
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY) || '{}');
      const savedPhone = sanitizePhone10(saved?.phone || '');
      if (savedPhone.length === 10) setPhoneInput(savedPhone);
      if (!nameInput && saved?.name) setNameInput(String(saved.name).trim());
    } catch {
      // ignore storage errors
    }
  }, [phoneInput, nameInput]);

  const fetchReferralAccount = useCallback(async (phoneToLoad, nameToLoad = '') => {
    const cleanPhone = sanitizePhone10(phoneToLoad);
    if (cleanPhone.length !== 10) return;

    setLoading(true);
    setError('');
    try {
      const [refRes, couponRes] = await Promise.all([
        erpApi.getReferralSummary(cleanPhone, nameToLoad),
        erpApi.getMyCoupons(cleanPhone),
      ]);

      const ref = refRes?.referral || null;
      setReferralData(ref);
      setMyCoupons(couponRes?.coupons || ref?.coupons || []);

      try {
        const prev = JSON.parse(localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY) || '{}');
        localStorage.setItem(
          CUSTOMER_PROFILE_STORAGE_KEY,
          JSON.stringify({
            ...prev,
            phone: cleanPhone,
            name: nameToLoad || ref?.name || prev?.name || '',
          })
        );
        window.dispatchEvent(new Event('ck:profile-updated'));
      } catch {
        // ignore storage errors
      }

      if (onSaveCustomerPhone) {
        onSaveCustomerPhone(cleanPhone, nameToLoad || ref?.name || '');
      }
    } catch (err) {
      setError(err?.message || 'Referral details load nahi ho paye. Dobara try karein.');
    } finally {
      setLoading(false);
    }
  }, [onSaveCustomerPhone]);

  useEffect(() => {
    const clean = sanitizePhone10(phoneInput);
    if (clean.length === 10) {
      fetchReferralAccount(clean, nameInput);
    }
  }, [phoneInput, fetchReferralAccount]);

  useEffect(() => {
    const clean = sanitizePhone10(phoneInput);
    if (!socket || clean.length !== 10) return undefined;

    const handleRewardUnlocked = (payload) => {
      if (sanitizePhone10(payload?.ownerPhone) === clean) {
        setStatusMsg('Badhai ho! 2 friends ke orders complete — 1 Free Chai + ₹40 OFF coupon unlock ho gaya!');
        fetchReferralAccount(clean, nameInput);
      }
    };

    socket.on('referral:reward_unlocked', handleRewardUnlocked);
    return () => {
      socket.off('referral:reward_unlocked', handleRewardUnlocked);
    };
  }, [phoneInput, nameInput, fetchReferralAccount]);

  const referralCode = referralData?.referralCode || '';

  const referralLink = useMemo(() => {
    if (!referralCode || typeof window === 'undefined') return '';
    return `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
  }, [referralCode]);

  const shareMessage = useMemo(() => {
    if (!referralCode) return '';
    return [
      `☕ *Indori Tea Night* — Garam Kulhad Chai, Bun Maska & Late-Night Snacks!`,
      ``,
      `🎁 *Special Friend Offer:* Mere referral link se order karne par aapko milega seedha *₹10 INSTANT OFF* aapke order par!`,
      `🔑 Referral Code: *${referralCode}*`,
      `👇 Is link par click karke order karein (₹10 OFF auto-apply ho jayega):`,
      `${referralLink}`,
    ].join('\n');
  }, [referralCode, referralLink]);

  const handleCopy = async (text, type, message) => {
    if (!text) return;
    const ok = await copyTextSafe(text);
    if (ok) {
      setCopiedType(type);
      setStatusMsg(message);
      setTimeout(() => setCopiedType(''), 2200);
    }
  };

  const handleWhatsAppShare = () => {
    if (!shareMessage) return;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleInstagramShare = async () => {
    if (!shareMessage) return;
    await copyTextSafe(shareMessage);
    setCopiedType('insta');
    setStatusMsg('₹10 OFF offer + Referral Link copy ho gaya! Instagram DM ya Story me paste karein.');
    setTimeout(() => setCopiedType(''), 2500);
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleGenerateSubmit = (e) => {
    e.preventDefault();
    const clean = sanitizePhone10(phoneInput);
    if (clean.length !== 10) {
      setError('Apna valid 10-digit mobile number daalein.');
      return;
    }
    fetchReferralAccount(clean, nameInput);
  };

  const qualifiedCount = Number(referralData?.qualifiedCount || 0);
  const progressInCycle = Number(referralData?.progressInCycle ?? (qualifiedCount % 2));
  const friendsNeeded = Number(referralData?.friendsNeededForNextReward ?? (2 - progressInCycle));
  const rewardsEarned = Number(referralData?.rewardsEarned || 0);
  const progressPct = Math.min(100, (progressInCycle / 2) * 100);

  return (
    <Box sx={{ bgcolor: CHAI_THEME.bgCanvas, minHeight: '100%' }}>
      {/* Header Banner */}
      <Box
        sx={{
          p: { xs: 2.25, sm: 3 },
          background: `linear-gradient(135deg, ${CHAI_THEME.ink} 0%, ${CHAI_THEME.primary} 60%, ${CHAI_THEME.secondary} 100%)`,
          color: '#FFFDF9',
          position: 'relative',
        }}
      >
        {onClose && (
          <IconButton
            onClick={onClose}
            aria-label="Close"
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              color: '#FFFDF9',
              bgcolor: 'rgba(255,255,255,0.14)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.24)' },
            }}
          >
            <X size={18} />
          </IconButton>
        )}

        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <Chip
            size="small"
            icon={<Sparkles size={13} color="#29150A" />}
            label="REFER & EARN • DOUBLE REWARD"
            sx={{
              bgcolor: '#FDE68A',
              color: '#29150A',
              fontWeight: 900,
              fontSize: '0.7rem',
            }}
          />
        </Stack>

        <Typography variant="h5" fontWeight={900} sx={{ lineHeight: 1.2, pr: 4 }}>
          Invite 2 Friends, Pao 1 Free Chai + ₹40 OFF!
        </Typography>
        <Typography variant="body2" sx={{ color: '#FFEDD5', mt: 0.75, opacity: 0.95 }}>
          Aapke friend ko bhi unke order par seedha <strong>₹10 OFF</strong> milega — bina kisi manual
          code ke!
        </Typography>
      </Box>

      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.5}>
          {error && (
            <Alert severity="error" onClose={() => setError('')} sx={{ borderRadius: 2.5 }}>
              {error}
            </Alert>
          )}

          {statusMsg && (
            <Alert severity="success" onClose={() => setStatusMsg('')} sx={{ borderRadius: 2.5 }}>
              {statusMsg}
            </Alert>
          )}

          {/* Dual Benefit Summary */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Paper
              elevation={0}
              sx={{
                flex: 1,
                p: 1.75,
                borderRadius: 2.5,
                bgcolor: '#FFF7ED',
                border: `1px solid ${CHAI_THEME.border}`,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Gift size={18} color={CHAI_THEME.primary} />
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: CHAI_THEME.ink }}>
                  Aapko Milega
                </Typography>
              </Stack>
              <Typography variant="body2" fontWeight={800} sx={{ color: CHAI_THEME.primary, mt: 0.5 }}>
                1 Free Kulhad Chai + ₹40 OFF
              </Typography>
              <Typography variant="caption" sx={{ color: CHAI_THEME.inkMuted }}>
                Har 2 friends ke order place hote hi directly Coupon Section me add hoga.
              </Typography>
            </Paper>

            <Paper
              elevation={0}
              sx={{
                flex: 1,
                p: 1.75,
                borderRadius: 2.5,
                bgcolor: '#ECFDF5',
                border: '1px solid #A7F3D0',
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Tag size={18} color="#065F46" />
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#065F46' }}>
                  Aapke Friend ko Milega
                </Typography>
              </Stack>
              <Typography variant="body2" fontWeight={800} sx={{ color: '#047857', mt: 0.5 }}>
                ₹10 INSTANT OFF Order Par
              </Typography>
              <Typography variant="caption" sx={{ color: '#065F46' }}>
                WhatsApp / Insta link par click karte hi ₹10 OFF auto-apply ho jayega.
              </Typography>
            </Paper>
          </Stack>

          {/* Phone Lookup / Registration Form if no referralData yet */}
          {!referralCode ? (
            <Paper
              component="form"
              onSubmit={handleGenerateSubmit}
              elevation={0}
              sx={{
                p: 2.25,
                borderRadius: 3,
                bgcolor: CHAI_THEME.surface,
                border: `1px solid ${CHAI_THEME.border}`,
              }}
            >
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: CHAI_THEME.ink }}>
                Apna Personal Referral Code Generate Karein
              </Typography>
              <Typography variant="caption" sx={{ color: CHAI_THEME.inkMuted, display: 'block', mb: 1.5 }}>
                Apna naam aur 10-digit WhatsApp/Mobile number daalein — aapka unique code turant ban
                jayega.
              </Typography>

              <Stack spacing={1.5}>
                <TextField
                  size="small"
                  fullWidth
                  label="Aapka Naam"
                  placeholder="e.g. Rahul"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                />
                <TextField
                  required
                  size="small"
                  fullWidth
                  label="10-Digit Mobile Number"
                  placeholder="e.g. 9876543210"
                  value={phoneInput}
                  inputProps={{ inputMode: 'numeric', maxLength: 10 }}
                  onChange={(e) => setPhoneInput(sanitizePhone10(e.target.value))}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  sx={{
                    bgcolor: CHAI_THEME.primary,
                    fontWeight: 800,
                    borderRadius: 2,
                    py: 1,
                    '&:hover': { bgcolor: CHAI_THEME.primaryHover },
                  }}
                >
                  {loading ? 'Loading...' : 'Get My Referral Code'}
                </Button>
              </Stack>
            </Paper>
          ) : (
            <>
              {/* User Referral Code & Share Card */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.25,
                  borderRadius: 3,
                  bgcolor: CHAI_THEME.surface,
                  border: `1.5px solid ${CHAI_THEME.secondary}`,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                  <Box>
                    <Typography variant="caption" fontWeight={700} sx={{ color: CHAI_THEME.inkMuted }}>
                      AAPKA PERSONAL REFERRAL CODE
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.4 }}>
                      <Typography
                        variant="h5"
                        fontWeight={900}
                        sx={{ color: CHAI_THEME.primary, letterSpacing: 1.2 }}
                      >
                        {referralCode}
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={copiedType === 'code' ? <Check size={14} /> : <Copy size={14} />}
                        onClick={() =>
                          handleCopy(referralCode, 'code', `Code ${referralCode} copy ho gaya!`)
                        }
                        sx={{
                          borderColor: CHAI_THEME.border,
                          color: CHAI_THEME.ink,
                          fontWeight: 800,
                          borderRadius: 2,
                          textTransform: 'none',
                        }}
                      >
                        {copiedType === 'code' ? 'Copied' : 'Copy Code'}
                      </Button>
                    </Stack>
                  </Box>

                  <Chip
                    size="small"
                    label={`Mobile: ${sanitizePhone10(phoneInput)}`}
                    sx={{ bgcolor: CHAI_THEME.surfaceWarm, color: CHAI_THEME.ink, fontWeight: 700 }}
                  />
                </Stack>

                <TextField
                  fullWidth
                  size="small"
                  label="Aapka Referral Link (Friend ko ₹10 OFF milega)"
                  value={referralLink}
                  InputProps={{
                    readOnly: true,
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() =>
                            handleCopy(
                              referralLink,
                              'link',
                              'Referral link copy ho gaya! Friend ko ₹10 OFF auto-apply hoga.'
                            )
                          }
                        >
                          {copiedType === 'link' ? (
                            <Check size={16} color="#15803D" />
                          ) : (
                            <Copy size={16} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mt: 1.75, bgcolor: CHAI_THEME.surfaceWarm }}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 1.75 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<MessageCircle size={17} />}
                    onClick={handleWhatsAppShare}
                    sx={{
                      bgcolor: '#16A34A',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      borderRadius: 2.5,
                      py: 1,
                      textTransform: 'none',
                      '&:hover': { bgcolor: '#15803D' },
                    }}
                  >
                    Share on WhatsApp (₹10 OFF Link)
                  </Button>

                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<Instagram size={17} />}
                    onClick={handleInstagramShare}
                    sx={{
                      background: 'linear-gradient(135deg, #E1306C 0%, #C13584 55%, #F56040 100%)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      borderRadius: 2.5,
                      py: 1,
                      textTransform: 'none',
                    }}
                  >
                    Share on Instagram (Copy Invite)
                  </Button>
                </Stack>
              </Paper>

              {/* Progress Tracker */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.25,
                  borderRadius: 3,
                  bgcolor: CHAI_THEME.surface,
                  border: `1px solid ${CHAI_THEME.border}`,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Users size={18} color={CHAI_THEME.primary} />
                    <Typography variant="subtitle2" fontWeight={800} sx={{ color: CHAI_THEME.ink }}>
                      Reward Progress ({progressInCycle}/2 Friends Ordered)
                    </Typography>
                  </Stack>
                  <Chip
                    size="small"
                    label={`${rewardsEarned} Rewards Unlocked`}
                    sx={{ bgcolor: '#DCFCE7', color: '#166534', fontWeight: 800 }}
                  />
                </Stack>

                <LinearProgress
                  variant="determinate"
                  value={progressPct}
                  sx={{
                    height: 10,
                    borderRadius: 5,
                    bgcolor: CHAI_THEME.surfaceWarm,
                    '& .MuiLinearProgress-bar': {
                      bgcolor: CHAI_THEME.primary,
                      borderRadius: 5,
                    },
                  }}
                />

                <Typography variant="caption" sx={{ color: CHAI_THEME.inkMuted, display: 'block', mt: 1 }}>
                  {friendsNeeded === 1
                    ? 'Bas 1 aur friend ka order place hote hi aapko 1 Free Chai + ₹40 OFF coupon mil jayega!'
                    : '2 friends ko link bhejein — har 2 friends ke order par 1 Free Chai + ₹40 OFF milega.'}{' '}
                  (Total successful referrals: <strong>{qualifiedCount}</strong>)
                </Typography>
              </Paper>

              {/* My Earned Coupons Section */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.25,
                  borderRadius: 3,
                  bgcolor: CHAI_THEME.surface,
                  border: `1px solid ${CHAI_THEME.border}`,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <Ticket size={18} color={CHAI_THEME.primary} />
                  <Typography variant="subtitle1" fontWeight={800} sx={{ color: CHAI_THEME.ink }}>
                    My Reward Coupons ({myCoupons.length})
                  </Typography>
                </Stack>

                {loading ? (
                  <Box sx={{ py: 3, textAlign: 'center' }}>
                    <CircularProgress size={26} sx={{ color: CHAI_THEME.primary }} />
                  </Box>
                ) : myCoupons.length === 0 ? (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2.5,
                      bgcolor: CHAI_THEME.surfaceWarm,
                      textAlign: 'center',
                    }}
                  >
                    <Coffee size={24} color={CHAI_THEME.secondary} />
                    <Typography variant="body2" fontWeight={700} sx={{ color: CHAI_THEME.ink, mt: 0.75 }}>
                      Abhi koi unlocked reward coupon nahi hai
                    </Typography>
                    <Typography variant="caption" sx={{ color: CHAI_THEME.inkMuted }}>
                      Upar diye WhatsApp button se 2 friends ko invite karein — reward coupon yahan
                      automatically aa jayega!
                    </Typography>
                  </Box>
                ) : (
                  <Stack spacing={1.25}>
                    {myCoupons.map((coupon) => (
                      <Paper
                        key={coupon._id || coupon.code}
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: 2.5,
                          bgcolor: '#ECFDF5',
                          border: '1.5px solid #6EE7B7',
                        }}
                      >
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          justifyContent="space-between"
                          alignItems={{ xs: 'flex-start', sm: 'center' }}
                          spacing={1}
                        >
                          <Box>
                            <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#065F46' }}>
                              {coupon.rewardTitle || `1 Free ${coupon.freeItem || 'Kulhad Chai'} + ₹40 OFF`}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#047857', display: 'block' }}>
                              Code: <strong>{coupon.code}</strong> • Min order: ₹
                              {coupon.minOrderAmount || 0}
                            </Typography>
                          </Box>

                          <Stack direction="row" spacing={1}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() =>
                                handleCopy(coupon.code, coupon.code, `Coupon ${coupon.code} copied!`)
                              }
                              sx={{
                                borderColor: '#059669',
                                color: '#065F46',
                                fontWeight: 700,
                                borderRadius: 2,
                                textTransform: 'none',
                              }}
                            >
                              Copy
                            </Button>
                            {onApplyCoupon && (
                              <Button
                                size="small"
                                variant="contained"
                                endIcon={<ArrowRight size={14} />}
                                onClick={() => onApplyCoupon(coupon)}
                                sx={{
                                  bgcolor: '#059669',
                                  fontWeight: 800,
                                  borderRadius: 2,
                                  textTransform: 'none',
                                  '&:hover': { bgcolor: '#047857' },
                                }}
                              >
                                Auto-Apply &amp; Order
                              </Button>
                            )}
                          </Stack>
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            </>
          )}
        </Stack>
      </Box>
    </Box>
  );
}