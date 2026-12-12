import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  FEED_PAGE_SIZE,
  fetchFeedPage,
  fetchOpenSession,
  fetchProfile,
  fetchRanking,
  fetchSession,
  fetchUserSessions,
  type RankingFilter,
} from '../lib/api'
import { useUserId } from './useAuth'

export const keys = {
  profile: (id: string | null) => ['profile', id] as const,
  feed: ['feed'] as const,
  ranking: (f: RankingFilter) => ['ranking', f] as const,
  userSessions: (id: string | null) => ['user-sessions', id] as const,
  openSession: (id: string | null) => ['open-session', id] as const,
  session: (id: string | undefined) => ['session', id] as const,
}

export function useMyProfile() {
  const uid = useUserId()
  return useQuery({
    queryKey: keys.profile(uid),
    queryFn: () => fetchProfile(uid!),
    enabled: Boolean(uid),
    staleTime: 5 * 60_000,
  })
}

export function useFeed() {
  return useInfiniteQuery({
    queryKey: keys.feed,
    queryFn: ({ pageParam }) => fetchFeedPage(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.length < FEED_PAGE_SIZE ? undefined : all.length),
  })
}

export function useRanking(filter: RankingFilter) {
  return useQuery({ queryKey: keys.ranking(filter), queryFn: () => fetchRanking(filter) })
}

export function useMySessions() {
  const uid = useUserId()
  return useQuery({
    queryKey: keys.userSessions(uid),
    queryFn: () => fetchUserSessions(uid!),
    enabled: Boolean(uid),
  })
}

export function useOpenSession() {
  const uid = useUserId()
  return useQuery({
    queryKey: keys.openSession(uid),
    queryFn: () => fetchOpenSession(uid!),
    enabled: Boolean(uid),
  })
}

export function useSession(id: string | undefined) {
  return useQuery({
    queryKey: keys.session(id),
    queryFn: () => fetchSession(id!),
    enabled: Boolean(id),
  })
}

/** À appeler après un post / une modif / une suppression */
export function useRefreshAll() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}
