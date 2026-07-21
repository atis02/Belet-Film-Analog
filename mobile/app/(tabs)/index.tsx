import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  ImageBackground,
  ListRenderItem,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { api, type Movie } from '@/lib/api';
import { colors, radius, spacing } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = 130;
const CARD_HEIGHT = CARD_WIDTH * 1.5;
const HERO_HEIGHT = 420;

interface MovieRow {
  title: string;
  movies: Movie[];
}

function groupMoviesByCategory(movies: Movie[]): MovieRow[] {
  const hasCategories = movies.some((movie) => movie.category?.name);

  if (!hasCategories) {
    return movies.length > 0 ? [{ title: 'Trending Now', movies }] : [];
  }

  const categoryMap = new Map<string, Movie[]>();
  const uncategorized: Movie[] = [];

  for (const movie of movies) {
    const categoryName = movie.category?.name;

    if (categoryName) {
      const existing = categoryMap.get(categoryName) ?? [];
      existing.push(movie);
      categoryMap.set(categoryName, existing);
    } else {
      uncategorized.push(movie);
    }
  }

  const rows = Array.from(categoryMap.entries())
    .map(([title, rowMovies]) => ({ title, movies: rowMovies }))
    .sort((a, b) => a.title.localeCompare(b.title));

  if (uncategorized.length > 0) {
    rows.unshift({ title: 'Trending Now', movies: uncategorized });
  }

  return rows;
}

export default function HomeScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMovies = useCallback(async () => {
    try {
      setError(null);
      const data = await api.getMovies(token);
      setMovies(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load movies.';
      setError(message);
    }
  }, [token]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchMovies();
      setLoading(false);
    })();
  }, [fetchMovies]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMovies();
    setRefreshing(false);
  }, [fetchMovies]);

  const featuredMovie = movies[0] ?? null;
  const movieRows = useMemo(() => groupMoviesByCategory(movies), [movies]);

  const openPlayer = useCallback(
    (movie: Movie) => {
      router.push({
        pathname: '/player/[id]',
        params: {
          id: movie.id,
          videoUrl: movie.videoUrl ?? '',
          title: movie.title,
        },
      });
    },
    [router],
  );

  const renderMovieCard: ListRenderItem<Movie> = useCallback(
    ({ item }) => (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => openPlayer(item)}
      >
        {item.thumbnailUrl ? (
          <Image source={{ uri: item.thumbnailUrl }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.cardPlaceholder]}>
            <Ionicons name="film-outline" size={28} color={colors.textMuted} />
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.releaseYear ? (
            <Text style={styles.cardYear}>{item.releaseYear}</Text>
          ) : null}
        </View>
      </Pressable>
    ),
    [openPlayer],
  );

  const renderCategoryRow = (row: MovieRow) => (
    <View key={row.title} style={styles.rowSection}>
      <Text style={styles.rowTitle}>{row.title}</Text>
      <FlatList
        data={row.movies}
        keyExtractor={(item) => item.id}
        renderItem={renderMovieCard}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rowList}
        ItemSeparatorComponent={() => <View style={styles.rowSeparator} />}
      />
    </View>
  );

  const renderHero = () => {
    if (!featuredMovie) {
      return null;
    }

    return (
      <View style={styles.heroContainer}>
        {featuredMovie.thumbnailUrl ? (
          <ImageBackground
            source={{ uri: featuredMovie.thumbnailUrl }}
            style={styles.heroBackground}
            resizeMode="cover"
          >
            <View style={styles.heroOverlay} />
          </ImageBackground>
        ) : (
          <View style={[styles.heroBackground, styles.heroFallback]}>
            <Ionicons name="film" size={64} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.heroContent}>
          <Text style={styles.heroLabel}>Featured</Text>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {featuredMovie.title}
          </Text>
          {featuredMovie.releaseYear ? (
            <Text style={styles.heroMeta}>{featuredMovie.releaseYear}</Text>
          ) : null}
          {featuredMovie.description ? (
            <Text style={styles.heroDescription} numberOfLines={3}>
              {featuredMovie.description}
            </Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.playButton,
              pressed && styles.playButtonPressed,
            ]}
            onPress={() => openPlayer(featuredMovie)}
          >
            <Ionicons name="play" size={22} color={colors.text} />
            <Text style={styles.playButtonText}>Play</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading catalog...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centered}>
          <Ionicons name="cloud-offline-outline" size={48} color={colors.textMuted} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={fetchMovies}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.topBar}>
          <Text style={styles.brand}>BeletFilm</Text>
        </View>

        {movies.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="videocam-off-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No movies available yet.</Text>
          </View>
        ) : (
          <>
            {renderHero()}
            <View style={styles.catalog}>
              {movieRows.map(renderCategoryRow)}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.5,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  errorText: {
    color: colors.error,
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  retryText: {
    color: colors.text,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: HERO_HEIGHT,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  heroContainer: {
    height: HERO_HEIGHT,
    width: SCREEN_WIDTH,
    position: 'relative',
  },
  heroBackground: {
    ...StyleSheet.absoluteFillObject,
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFallback: {
    backgroundColor: colors.surface,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 15, 0.55)',
  },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.xxl,
    backgroundColor: 'rgba(10, 10, 15, 0.85)',
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: spacing.xs,
  },
  heroMeta: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  heroDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    gap: spacing.sm,
    minWidth: 140,
  },
  playButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  playButtonText: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  catalog: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  rowSection: {
    gap: spacing.sm,
  },
  rowTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: spacing.lg,
  },
  rowList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  rowSeparator: {
    width: spacing.sm,
  },
  card: {
    width: CARD_WIDTH,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  cardImage: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceElevated,
  },
  cardPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardInfo: {
    marginTop: spacing.sm,
    gap: 2,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 17,
  },
  cardYear: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
