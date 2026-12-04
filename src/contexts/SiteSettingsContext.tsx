import { createPrimaryPalette } from '@/lib/branding';
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/services/supabase';

// Every module is controlled by the superadmin: disabled, all users, or premium only.
export type FeatureAccess = 'disabled' | 'all' | 'premium_only';
export const FEATURE_MODULES = [
  { id: 'live_room', name: 'Live Room', description: 'Live streaming sessions with chat' },
  { id: 'activations', name: 'Activations', description: 'Product activation and license management' },
  { id: 'roadmap', name: 'Roadmap & Issues', description: 'Feature requests and bug reports' },
  { id: 'showcase', name: 'Showcase', description: 'Member project gallery' },
  { id: 'trading_signals', name: 'Trading Signals', description: 'BUY / SELL / WAIT analysis and trade levels' },
  { id: 'marketplace', name: 'Marketplace', description: 'Indicators, MT5 EAs and creator products' },
  { id: 'vip_communities', name: 'VIP Communities', description: 'Paid private groups and memberships' },
  { id: 'market_news', name: 'Market News', description: 'Market news and economic calendar' },
  { id: 'wallet', name: 'Wallet', description: 'Balances, deposits, withdrawals and payouts' },
] as const;
export type FeatureModule = typeof FEATURE_MODULES[number]['id'];
type FeatureSettingKey = `feature_${FeatureModule}`;

export interface SiteSettings {
  site_name: string;
  site_tagline: string;
  site_description: string;
  primary_color: string;
  logo_url: string;
  logo_dark_url: string;
  favicon_url: string;
  support_email: string;
  support_url: string;
  [key: string]: string;
}

const DEFAULT_SETTINGS: SiteSettings = {
  site_name: import.meta.env.VITE_APP_NAME || 'AHMEDxALGO',
  site_tagline: import.meta.env.VITE_APP_TAGLINE || 'Trade Smarter. Build With Confidence.',
  site_description: import.meta.env.VITE_APP_DESCRIPTION || 'A trading hub for market analysis, education, signals, and trader communities.',
  primary_color: '#d6a84f',
  logo_url: '',
  logo_dark_url: '',
  favicon_url: '',
  support_email: '',
  support_url: '',
  feature_live_room: 'premium_only',
  feature_activations: 'premium_only',
  feature_roadmap: 'all',
  feature_showcase: 'all',
  feature_trading_signals: 'disabled',
  feature_marketplace: 'disabled',
  feature_vip_communities: 'disabled',
  feature_market_news: 'disabled',
  feature_wallet: 'disabled',
};

interface SiteSettingsContextType {
  settings: SiteSettings;
  isLoading: boolean;
  refresh: () => Promise<void>;
  updateSettings: (updates: Partial<SiteSettings>) => Promise<void>;
  uploadBrandingAsset: (file: File, type: 'logo' | 'logo_dark' | 'favicon') => Promise<string>;
  isFeatureEnabled: (feature: FeatureModule, isPremium?: boolean) => boolean;
  getFeatureAccess: (feature: FeatureModule) => FeatureAccess;
}

const SiteSettingsContext = createContext<SiteSettingsContextType | null>(null);

function applyPrimaryColor(hex: string) {
  const palette = createPrimaryPalette(hex);
  if (!palette) return;
  for (const [shade, { color, rgb }] of Object.entries(palette)) {
    document.documentElement.style.setProperty(`--color-primary-${shade}`, color);
    document.documentElement.style.setProperty(`--color-primary-${shade}-rgb`, rgb);
  }
}

function applyFavicon(url: string) {
  if (!url) return;
  const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement || document.createElement('link');
  link.rel = 'icon';
  link.href = url;
  if (!link.parentNode) document.head.appendChild(link);
}

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('site_settings').select('key, value');
      if (error) {
        console.error('Error fetching site settings:', error);
        return;
      }
      if (data) {
        const dbSettings: Record<string, string> = {};
        for (const row of data) {
          if (row.key in DEFAULT_SETTINGS) dbSettings[row.key] = row.value || '';
        }
        const merged = { ...DEFAULT_SETTINGS, ...dbSettings };
        if (!merged.site_name) merged.site_name = DEFAULT_SETTINGS.site_name;
        if (!merged.site_tagline) merged.site_tagline = DEFAULT_SETTINGS.site_tagline;
        setSettings(merged);
        applyPrimaryColor(merged.primary_color);
        applyFavicon(merged.favicon_url);
        document.title = `${merged.site_name} - Trading Platform`;
      }
    } catch (error) {
      console.error('Error loading site settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const updateSettings = useCallback(async (updates: Partial<SiteSettings>) => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    const response = await fetch(`${API_URL}/api/site-settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to update settings');
    }
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    applyPrimaryColor(newSettings.primary_color);
    applyFavicon(newSettings.favicon_url);
    document.title = `${newSettings.site_name} - Trading Platform`;
  }, [settings]);

  const uploadBrandingAsset = useCallback(async (file: File, type: 'logo' | 'logo_dark' | 'favicon'): Promise<string> => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    const response = await fetch(`${API_URL}/api/site-settings/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: formData,
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to upload file');
    }
    const data = await response.json();
    const key = data.key as string;
    setSettings(prev => ({ ...prev, [key]: data.url }));
    if (key === 'favicon_url') applyFavicon(data.url);
    return data.url;
  }, []);

  const getFeatureAccess = useCallback((feature: FeatureModule): FeatureAccess => {
    const value = settings[`feature_${feature}`];
    if (value === 'disabled' || value === 'all' || value === 'premium_only') return value;
    return DEFAULT_SETTINGS[`feature_${feature}`] as FeatureAccess;
  }, [settings]);

  const isFeatureEnabled = useCallback((feature: FeatureModule, isPremium = false): boolean => {
    const access = getFeatureAccess(feature);
    return access === 'all' || (access === 'premium_only' && isPremium);
  }, [getFeatureAccess]);

  return (
    <SiteSettingsContext.Provider value={{ settings, isLoading, refresh: fetchSettings, updateSettings, uploadBrandingAsset, isFeatureEnabled, getFeatureAccess }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  return context;
}
