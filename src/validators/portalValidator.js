'use strict';

const { AppError } = require('../utils/errors');

const ALLOWED_ELEMENT_TYPES = new Set([
  'text',
  'image',
  'login_button',
  'voucher_form',
  'link_button',
  'divider',
  'spacer'
]);

const ALLOWED_CARD_STYLES = new Set(['glass', 'solid', 'none']);
const ALLOWED_FONTS = new Set(['display', 'body']);
const ALLOWED_ALIGNS = new Set(['left', 'center', 'right']);
const ALLOWED_FITS = new Set(['cover', 'contain']);
const ALLOWED_VARIANTS = new Set(['solid', 'outline']);
const ALLOWED_LOGIN_MODES = new Set(['trial', 'account']);
const ALLOWED_VOUCHER_MODES = new Set(['voucher', 'userpass']);

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function cleanString(val, maxLen = 500, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

function cleanColor(val, fallback = '#0B1530') {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return fallback;
}

/**
 * Prevents javascript:, data:, vbscript: URI injection on image src, href, and targetUrl.
 */
function cleanSafeUrl(val, allowEmpty = true) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 1024);
  if (!trimmed) return allowEmpty ? '' : '#';

  // Block dangerous schemes
  const lower = trimmed.toLowerCase().replace(/\s+/g, '');
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    throw new AppError('Đường dẫn URL chứa giao thức không an toàn', 400, 'UNSAFE_URL');
  }

  return trimmed;
}

function sanitizePageSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AppError('Cấu hình pageSettings không hợp lệ', 400, 'INVALID_PAGE_SETTINGS');
  }

  const bgImage = cleanSafeUrl(
    raw.bgImage !== undefined ? raw.bgImage : (raw.backgroundImage || ''),
    true
  );

  return {
    title: cleanString(raw.title, 120, 'Wi-Fi dành cho khách'),
    bgColor: cleanColor(raw.bgColor || raw.backgroundColor, '#0B1530'),
    bgImage,
    overlay: clampNumber(raw.overlay !== undefined ? raw.overlay : raw.overlayOpacity, 0, 1, 0.25),
    cardStyle: ALLOWED_CARD_STYLES.has(raw.cardStyle) ? raw.cardStyle : 'glass',
    cardColor: cleanColor(raw.cardColor, '#0F1C3F'),
    cardOpacity: clampNumber(raw.cardOpacity, 0.1, 1, 0.72),
    accent: cleanColor(raw.accent, '#E2C27A'),
    maxWidth: clampNumber(raw.maxWidth, 280, 800, 420)
  };
}

function sanitizeElement(raw, index) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AppError(`Phần tử tại vị trí ${index} không hợp lệ`, 400, 'INVALID_ELEMENT');
  }

  if (!ALLOWED_ELEMENT_TYPES.has(raw.type)) {
    throw new AppError(`Loại phần tử "${raw.type}" không được hỗ trợ`, 400, 'UNSUPPORTED_ELEMENT_TYPE');
  }

  const base = {
    id: cleanString(raw.id, 64, `el_${index}_${Date.now()}`),
    type: raw.type,
    marginBottom: clampNumber(raw.marginBottom, 0, 160, 16)
  };

  switch (raw.type) {
    case 'text':
      return {
        ...base,
        content: cleanString(raw.content, 2000, ''),
        font: ALLOWED_FONTS.has(raw.font) ? raw.font : 'body',
        fontSize: clampNumber(raw.fontSize, 8, 96, 16),
        fontWeight: cleanString(String(raw.fontWeight || '400'), 10, '400'),
        color: cleanColor(raw.color || raw.textColor, '#F8FAFC'),
        align: ALLOWED_ALIGNS.has(raw.align || raw.textAlign) ? (raw.align || raw.textAlign) : 'center',
        letterSpacing: clampNumber(raw.letterSpacing, -0.1, 1, 0),
        uppercase: Boolean(raw.uppercase)
      };

    case 'image':
      return {
        ...base,
        src: cleanSafeUrl(raw.src, true),
        alt: cleanString(raw.alt, 250, ''),
        height: clampNumber(raw.height, 24, 800, 168),
        radius: clampNumber(raw.radius !== undefined ? raw.radius : raw.borderRadius, 0, 100, 16),
        fit: ALLOWED_FITS.has(raw.fit || raw.objectFit) ? (raw.fit || raw.objectFit) : 'cover'
      };

    case 'login_button':
      return {
        ...base,
        label: cleanString(raw.label, 120, 'Kết nối Wi-Fi'),
        icon: cleanString(raw.icon, 32, 'wifi'),
        mode: ALLOWED_LOGIN_MODES.has(raw.mode) ? raw.mode : 'trial',
        username: cleanString(raw.username, 120, ''),
        password: cleanString(raw.password, 120, ''),
        targetUrl: cleanSafeUrl(raw.targetUrl, true),
        variant: ALLOWED_VARIANTS.has(raw.variant) ? raw.variant : 'solid',
        bg: cleanColor(raw.bg || raw.backgroundColor, '#E2C27A'),
        color: cleanColor(raw.color || raw.textColor, '#0B1530'),
        radius: clampNumber(raw.radius !== undefined ? raw.radius : raw.borderRadius, 0, 60, 14)
      };

    case 'voucher_form':
      return {
        ...base,
        mode: ALLOWED_VOUCHER_MODES.has(raw.mode) ? raw.mode : 'voucher',
        label: cleanString(raw.label, 120, 'Mã truy cập'),
        passLabel: cleanString(raw.passLabel, 120, 'Mật khẩu'),
        placeholder: cleanString(raw.placeholder, 120, ''),
        voucherPassword: raw.voucherPassword === 'empty' ? 'empty' : 'same',
        btnText: cleanString(raw.btnText, 120, 'Đăng nhập'),
        icon: cleanString(raw.icon, 32, 'login'),
        targetUrl: cleanSafeUrl(raw.targetUrl, true),
        variant: ALLOWED_VARIANTS.has(raw.variant) ? raw.variant : 'outline',
        bg: cleanColor(raw.bg || raw.btnBg, '#E2C27A'),
        color: cleanColor(raw.color, '#E2C27A'),
        radius: clampNumber(raw.radius, 0, 60, 14)
      };

    case 'link_button':
      return {
        ...base,
        label: cleanString(raw.label, 120, 'Xem thêm'),
        href: cleanSafeUrl(raw.href, false),
        icon: cleanString(raw.icon, 32, 'external'),
        variant: ALLOWED_VARIANTS.has(raw.variant) ? raw.variant : 'outline',
        bg: cleanColor(raw.bg, '#F8FAFC'),
        color: cleanColor(raw.color, '#F8FAFC'),
        radius: clampNumber(raw.radius, 0, 60, 14)
      };

    case 'divider':
      return {
        ...base,
        label: cleanString(raw.label, 80, ''),
        color: cleanColor(raw.color, '#94A3B8')
      };

    case 'spacer':
      return {
        ...base,
        height: clampNumber(raw.height, 2, 300, 24)
      };

    default:
      return base;
  }
}

function validatePortalConfig(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError('Dữ liệu cấu hình không hợp lệ', 400, 'INVALID_PAYLOAD');
  }

  if (!Array.isArray(payload.elements)) {
    throw new AppError('Danh sách thành phần (elements) phải là một mảng', 400, 'INVALID_ELEMENTS_ARRAY');
  }

  if (payload.elements.length > 60) {
    throw new AppError('Số lượng thành phần vượt quá giới hạn cho phép (tối đa 60)', 400, 'TOO_MANY_ELEMENTS');
  }

  const pageSettings = sanitizePageSettings(payload.pageSettings);
  const elements = payload.elements.map((el, idx) => sanitizeElement(el, idx));

  return {
    version: 2,
    pageSettings,
    elements
  };
}

module.exports = {
  validatePortalConfig,
  cleanSafeUrl
};

