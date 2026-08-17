import { supabase } from './supabase';
import { parseQueryToTags } from './orchestrator';
import { saveLastSearch, getLastSearch } from './db';

/**
 * Dataset search utility — loads from tagged 1,673-artisan JSON (online only).
 * Covers Uyo, Eket, Abak, Oron, Etinan — deduplicated by placeId.
 * Dataset stays ONLINE so ads can load on every search.
 * DEVSTATE: updated 2026-07-26 (tags[] field, isArtisan filter, proximity sort)
 */

export interface Artisan {
  title: string;
  categoryName: string;
  categories: string[];
  tags?: string[];
  isArtisan?: boolean;
  address: string;
  street: string;
  city: string;
  phone: string;
  phoneUnformatted: string;
  claimThisBusiness: boolean;
  totalScore: number;
  reviewsCount: number;
  isOpenNow?: boolean;
  imageUrl?: string;
  permanentlyClosed: boolean;
  temporarilyClosed: boolean;
  placeId: string;
  location?: { lat: number; lng: number };
  distanceKm?: number;
  isPrioritized?: boolean;
  url?: string;
  kgmid?: string;
  // added fields for supabase response
  is_claimed?: boolean;
  wa_id?: string;
}

let _cache: Artisan[] | null = null;

/** Fetch and cache the tagged dataset (online). Returns empty array if offline. */
export async function loadDataset(): Promise<Artisan[]> {
  if (_cache) return _cache;
  try {
    const res = await fetch('/nno_utom_tagged.json');
    const data = await res.json();
    _cache = data as Artisan[];
    return _cache;
  } catch {
    try {
      const res = await fetch('/nno_utom_merged.json');
      const data = await res.json();
      _cache = data as Artisan[];
      return _cache;
    } catch {
      return [];
    }
  }
}

/** Haversine distance in km between two GPS points */
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface SearchOptions {
  userLat?: number;
  userLng?: number;
  offset?: number;
  limit?: number;
}

/**
 * Search artisans by category/query using Supabase RPC.
 * Falls back to IDB cached results if offline.
 */
export async function searchArtisans(
  category: string,
  options: SearchOptions = {}
): Promise<Artisan[]> {
  const { userLat, userLng, offset = 0, limit = 5 } = options;
  const query = category.toLowerCase().trim();
  
  const { tags, category: canonicalCategory } = parseQueryToTags(query);
  const radiusKm = 20;

  try {
    const { data, error } = await supabase.rpc('artisans_search', {
      p_lat: userLat ?? 5.03, // default to Uyo roughly if missing
      p_lng: userLng ?? 7.92,
      p_radius: radiusKm * 1000,
      p_tags: tags.length ? tags : null,
      p_category: canonicalCategory || null,
      p_query: query,
      p_limit: limit,
      p_offset: offset
    });

    if (error) throw error;
    
    // Map RPC return type to Artisan interface
    const mapped = (data || []).map((row: any) => ({
      title: row.business_name,
      categoryName: row.category,
      categories: [row.category],
      tags: row.tags,
      address: [row.area, row.city].filter(Boolean).join(', '),
      street: row.area || '',
      city: row.city || '',
      phone: row.phone || '',
      phoneUnformatted: row.phone || '',
      claimThisBusiness: !row.is_claimed,
      is_claimed: row.is_claimed,
      wa_id: row.wa_id,
      totalScore: row.rating || 0,
      reviewsCount: 0,
      permanentlyClosed: false,
      temporarilyClosed: false,
      placeId: row.id,
      distanceKm: row.distance_m ? row.distance_m / 1000 : 999,
      isPrioritized: row.is_claimed || row.is_verified
    })) as Artisan[];

    await saveLastSearch({
      query,
      category: canonicalCategory || query,
      results: mapped,
      cachedAt: Date.now()
    });

    return mapped;
  } catch (err) {
    console.warn("Supabase search failed, falling back to IDB", err);
    const cached = await getLastSearch();
    return (cached?.results as Artisan[]) || [];
  }
}

/** Total artisan contacts — excludes banks/ATMs/non-artisans */
export async function getTotalContacts(): Promise<number> {
  const all = await loadDataset();
  return all.filter((a) => a.phoneUnformatted && a.isArtisan !== false).length;
}

/** Inject a newly onboarded artisan into the local session cache */
export function injectArtisan(newArtisan: Artisan) {
  if (_cache) {
    _cache.unshift(newArtisan);
  }
}
