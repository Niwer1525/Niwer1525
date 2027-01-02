export type LangDict = Record<string, string>;
export type LanguageColorMap = Record<string, string>;

export interface RenderContext {
    apiBaseUrl?: string;
}

export interface ModalTab {
    id: string;
    titleKey: string;
    content: string;
    isActive?: boolean;
}

export interface NavButton {
    id?: string;
    url: string;
    labelKey: string;
    accessType?: string;
    onClick?: string;
}

export interface JumpLink {
    id: string;
    label: string;
    count?: number;
    data?: Record<string, string>;
}

export interface SeasonalData {
    background: string;
    glow: string;
    emoji: string;
}

export interface PackageData {
    id?: string;
    slug: string;
    name?: string;
    paymentLink?: string;
    payment_link?: string;
    payment_type?: string;
    price_id?: string;
    displayed_price?: number | string;
    price?: number | string;
    currency?: string;
    image?: string;
    images?: string[];
    [key: string]: unknown;
}

export interface FilterPackage extends PackageData {
    filterTags?: string[];
}

export interface CategoryData {
    id?: string;
    slug?: string;
    name?: string;
    packages?: PackageData[];
    subcategories?: CategoryData[];
}

export interface StripePrice {
    id?: string;
    amount: number;
    currency: string;
    isDefault?: boolean;
}

export interface StripePrices {
    byId: Record<string, StripePrice>;
    byProduct: Record<string, StripePrice[]>;
}

export interface StoreContext {
    lang: string;
    langDict: LangDict;
    defaultCurrency: string;
    stripePrices: StripePrices;
}

export interface ProjectData {
    name: string;
    video_id?: string;
    image?: string;
    tags?: string[];
    links?: Record<string, string>;
}

export interface GistFile {
    language?: string;
}

export interface GistData {
    description?: string;
    createdAt: string;
    htmlUrl: string;
    files?: Record<string, GistFile>;
}

export interface LanguageStat {
    name: string;
    percent: number;
}

export interface StatisticsData {
    gh_gists?: GistData[];
    [key: string]: unknown;
}

export interface BlogSource {
    date: string;
    url?: string;
    authors?: string[];
}

export interface BlogReaction {
    type: string;
    count: number;
    selected: boolean;
}

export interface BlogTopic {
    slug: string;
    label: string;
    post_count?: number;
}

export interface BlogPost {
    slug: string;
    title: string;
    summary?: string;
    content_markdown?: string;
    published_at: string;
    reading_time_minutes?: number;
    sources?: BlogSource[];
    reactions?: BlogReaction[];
    topics?: BlogTopic[];
}

export enum Languages {
    EN = 'en',
    FR = 'fr'
}

export interface TermsVersion {
    terms_of_service: {
        version: string;
        effective: string;
        sha256_english: string; // SHA256 hash of the English translation of the terms of service content for integrity verification
        sha256_french: string; // SHA256 hash of the French translation of the terms of service content for integrity verification
        url: string; // URL to the terms of service document
    };
    terms_of_sale: {
        version: string;
        effective: string;
        sha256_english: string; // SHA256 hash of the English translation of the terms of sale content for integrity verification
        sha256_french: string; // SHA256 hash of the French translation of the terms of sale content for integrity verification
        url: string; // URL to the terms of sale document
    };
    privacy_policy: {
        version: string;
        effective: string;
        sha256_english: string; // SHA256 hash of the English translation of the privacy policy content for integrity verification
        sha256_french: string; // SHA256 hash of the French translation of the privacy policy content for integrity verification
        url: string; // URL to the privacy policy document
    };
}