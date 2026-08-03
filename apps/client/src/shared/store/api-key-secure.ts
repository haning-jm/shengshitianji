/**
 * apiKey 安全存储工具
 *
 * 基于 Web Crypto API (SubtleCrypto) 的 AES-GCM 加密，避免 apiKey 明文落在 localStorage。
 * 密钥从设备指纹派生（PBKDF2），IV 每次加密随机生成。
 *
 * 加密格式：`enc:` + base64( IV(12B) || ciphertext || authTag(16B) )
 * AES-GCM 的 encrypt 输出即 ciphertext || authTag，authTag 固定 16 字节附加在密文末尾。
 *
 * 说明：Web Crypto API (crypto.subtle) 在浏览器 / Android WebView / Tauri WebView 中均可用。
 */

const ENC_PREFIX = 'enc:';
const IV_LENGTH = 12;
// PBKDF2 salt 的 localStorage 键：首次派生时把指纹哈希持久化，后续一律沿用，
// 避免浏览器升级/窗口缩放/分辨率变化导致指纹改变 → 派生密钥改变 → 历史密文全部无法解密。
const SALT_KEY = 'ziwei-apikey-salt';

// 设备指纹：用 navigator + screen 信息拼接，作为 PBKDF2 salt 的来源
function getDeviceFingerprint(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const lang = typeof navigator !== 'undefined' ? navigator.language : '';
  const w = typeof screen !== 'undefined' ? screen.width : 0;
  const h = typeof screen !== 'undefined' ? screen.height : 0;
  return `${ua}|${lang}|${w}x${h}`;
}

const PBKDF2_ITERATIONS = 100_000;
// 静态 passphrase（与设备指纹 salt 配合派生密钥；指纹本身已具备设备唯一性）
const KEY_PASSPHRASE = 'ziwei-apikey-v1';

// 缓存派生密钥，避免每次加解密都重复 PBKDF2（耗时操作）
let cachedKey: Promise<CryptoKey> | null = null;

/** 计算设备指纹的 SHA-256 作为 PBKDF2 的 salt；首次计算后持久化复用 */
async function getSalt(): Promise<ArrayBuffer> {
  try {
    const persisted = localStorage.getItem(SALT_KEY);
    if (persisted) {
      return base64ToBytes(persisted).buffer as ArrayBuffer;
    }
  } catch {
    // localStorage 不可用（隐私模式等）：降级为每次按指纹计算（与旧行为一致）
  }
  const data = new TextEncoder().encode(getDeviceFingerprint());
  const digest = await crypto.subtle.digest('SHA-256', data);
  try {
    localStorage.setItem(SALT_KEY, bytesToBase64(new Uint8Array(digest)));
  } catch {
    // 持久化失败不影响本次加解密
  }
  return digest;
}

/** 派生 AES-GCM 256 位密钥（带缓存） */
function deriveKey(): Promise<CryptoKey> {
  if (!cachedKey) {
    cachedKey = (async () => {
      const salt = await getSalt();
      const baseKey = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(KEY_PASSPHRASE),
        { name: 'PBKDF2' },
        false,
        ['deriveKey'],
      );
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      );
    })();
  }
  return cachedKey;
}

/** 判断值是否为加密格式（以 `enc:` 前缀开头） */
export function isEncrypted(value: string | undefined | null): boolean {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * 加密 apiKey，返回 `enc:` + base64( IV || ciphertext || authTag )
 * 加密失败时回退明文（确保可用性优先）
 */
export async function encryptApiKey(apiKey: string): Promise<string> {
  if (!apiKey) return '';
  // 已经是加密格式则原样返回，避免双重加密
  if (isEncrypted(apiKey)) return apiKey;
  try {
    const key = await deriveKey();
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const plaintext = new TextEncoder().encode(apiKey);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    const cipher = new Uint8Array(cipherBuf);
    const combined = new Uint8Array(IV_LENGTH + cipher.length);
    combined.set(iv, 0);
    combined.set(cipher, IV_LENGTH);
    return ENC_PREFIX + bytesToBase64(combined);
  } catch (err) {
    console.error('[api-key-secure] encryptApiKey 失败，回退明文:', err);
    return apiKey;
  }
}

/**
 * 解密 apiKey；非加密格式或解密失败返回 null（调用方按明文/空处理）
 */
export async function decryptApiKey(encrypted: string): Promise<string | null> {
  if (!encrypted) return null;
  if (!isEncrypted(encrypted)) return null;
  try {
    const key = await deriveKey();
    const combined = base64ToBytes(encrypted.slice(ENC_PREFIX.length));
    if (combined.length <= IV_LENGTH) return null;
    const iv = combined.slice(0, IV_LENGTH);
    const cipher = combined.slice(IV_LENGTH);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    return new TextDecoder().decode(plainBuf);
  } catch (err) {
    console.error('[api-key-secure] decryptApiKey 失败:', err);
    return null;
  }
}

// ==================== zustand persist 存储适配器 ====================

/**
 * 自定义 StateStorage：getItem 解密 apiKey，setItem 加密 apiKey。
 * in-memory 始终持有明文 apiKey（getActiveModel 等同步调用无需改动），
 * localStorage 始终持有密文 apiKey。
 *
 * 兼容旧版明文：getItem 读取到非加密格式时原样返回（保持明文可用），
 * 下一次 setItem 会自动加密。
 */
const STORAGE_KEY = 'ziwei-ai-models';

interface StoredModel {
  apiKey?: string;
  [k: string]: unknown;
}

interface PersistedShape {
  state?: { models?: StoredModel[]; [k: string]: unknown };
  version?: number;
}

/** 对单个 state 对象内的所有 models.apiKey 执行解密（原地修改） */
async function decryptApiKeysInPlace(parsed: PersistedShape): Promise<void> {
  const models = parsed?.state?.models;
  if (!Array.isArray(models)) return;
  await Promise.all(
    models.map(async (m) => {
      if (m && isEncrypted(m.apiKey)) {
        const decrypted = await decryptApiKey(m.apiKey as string);
        if (decrypted !== null) {
          m.apiKey = decrypted;
        }
        // 解密失败保留密文（不可用但不丢失数据）
      }
    }),
  );
}

/** 对单个 state 对象内的所有 models.apiKey 执行加密（原地修改） */
async function encryptApiKeysInPlace(parsed: PersistedShape): Promise<void> {
  const models = parsed?.state?.models;
  if (!Array.isArray(models)) return;
  await Promise.all(
    models.map(async (m) => {
      if (m && m.apiKey && !isEncrypted(m.apiKey)) {
        m.apiKey = await encryptApiKey(m.apiKey);
      }
    }),
  );
}

/**
 * 创建安全存储适配器（供 zustand persist 的 `storage` 选项使用）。
 * createJSONStorage 支持 getItem/setItem 返回 Promise。
 */
export function createSecureStorage() {
  return {
    getItem(name: string): string | null | Promise<string | null> {
      if (name !== STORAGE_KEY) {
        return localStorage.getItem(name);
      }
      const raw = localStorage.getItem(name);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as PersistedShape;
        // 异步解密后返回明文 JSON 字符串（createJSONStorage 会再次 JSON.parse）
        return decryptApiKeysInPlace(parsed).then(() => JSON.stringify(parsed));
      } catch {
        return raw;
      }
    },
    setItem(name: string, value: string): void | Promise<void> {
      if (name !== STORAGE_KEY) {
        localStorage.setItem(name, value);
        return;
      }
      try {
        const parsed = JSON.parse(value) as PersistedShape;
        return encryptApiKeysInPlace(parsed).then(() => {
          localStorage.setItem(name, JSON.stringify(parsed));
        });
      } catch {
        localStorage.setItem(name, value);
      }
    },
    removeItem(name: string): void | Promise<void> {
      localStorage.removeItem(name);
    },
  };
}

// ==================== 独立迁移工具 ====================

/**
 * 独立迁移函数：直接读取 localStorage，把明文 apiKey 加密后写回。
 * 返回迁移的 apiKey 数量。供首次升级或手动调用。
 *
 * 与 zustand store 解耦，可在应用启动时调用以确保 localStorage 无明文。
 */
export async function migrateApiKeyToSecureStore(): Promise<number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as PersistedShape;
    const models = parsed?.state?.models;
    if (!Array.isArray(models)) return 0;
    let count = 0;
    for (const m of models) {
      if (m && m.apiKey && !isEncrypted(m.apiKey)) {
        m.apiKey = await encryptApiKey(m.apiKey);
        count++;
      }
    }
    if (count > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return count;
  } catch (err) {
    console.error('[api-key-secure] migrateApiKeyToSecureStore 失败:', err);
    return 0;
  }
}
