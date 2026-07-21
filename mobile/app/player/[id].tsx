import { Ionicons } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { colors, radius, spacing } from '@/constants/theme';

function getParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ? raw.trim() : undefined;
}

interface ActiveVideoPlayerProps {
  uri: string;
  title: string;
  onBack: () => void;
}

function ActiveVideoPlayer({ uri, title, onBack }: ActiveVideoPlayerProps) {
  const insets = useSafeAreaInsets();
  const videoRef = useRef<VideoView>(null);
  const hasEnteredFullscreen = useRef(false);
  const isLeaving = useRef(false);

  const [isBuffering, setIsBuffering] = useState(true);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.play();
  });

  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'loading' || status === 'idle') {
      setIsBuffering(true);
      setPlaybackError(null);
    }

    if (status === 'readyToPlay') {
      setIsBuffering(false);
      setPlaybackError(null);

      if (!hasEnteredFullscreen.current) {
        hasEnteredFullscreen.current = true;
        void videoRef.current?.enterFullscreen();
      }
    }

    if (status === 'error') {
      setIsBuffering(false);
      setPlaybackError(error?.message ?? 'Unable to play this video.');
    }
  });

  useEffect(() => {
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE,
    );

    // Do not call player.pause() here — useVideoPlayer already releases
    // the native player on unmount, and pausing a released object crashes.
    return () => {
      void ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
    };
  }, []);

  const handleBack = useCallback(async () => {
    if (isLeaving.current) {
      return;
    }

    isLeaving.current = true;

    try {
      player.pause();
    } catch {
      // Player may already be releasing.
    }

    try {
      await videoRef.current?.exitFullscreen();
    } catch {
      // Fullscreen may already be closed.
    }

    await ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP,
    );
    onBack();
  }, [onBack, player]);

  return (
    <View style={styles.playerContainer}>
      <StatusBar hidden />

      <VideoView
        ref={videoRef}
        style={styles.video}
        player={player}
        nativeControls
        allowsFullscreen
        contentFit="contain"
        fullscreenOptions={{
          enable: true,
          orientation: 'landscape',
        }}
      />

      <Pressable
        style={({ pressed }) => [
          styles.backButton,
          { top: insets.top + spacing.sm },
          pressed && styles.backButtonPressed,
        ]}
        onPress={() => {
          void handleBack();
        }}
        hitSlop={12}
      >
        <Ionicons name="chevron-back" size={24} color={colors.text} />
      </Pressable>

      {title ? (
        <View style={[styles.titleBar, { top: insets.top + spacing.sm }]}>
          <Text style={styles.titleText} numberOfLines={1}>
            {title}
          </Text>
        </View>
      ) : null}

      {isBuffering ? (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.overlayText}>Loading video...</Text>
        </View>
      ) : null}

      {playbackError ? (
        <View style={styles.overlay}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={styles.errorText}>{playbackError}</Text>
          <Pressable style={styles.retryButton} onPress={handleBack}>
            <Text style={styles.retryText}>Go Back</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function PlayerScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { id, videoUrl, title } = useLocalSearchParams<{
    id: string;
    videoUrl?: string;
    title?: string;
  }>();

  const movieId = getParam(id);
  const routeVideoUrl = getParam(videoUrl);
  const routeTitle = getParam(title);

  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string | undefined>(
    routeVideoUrl,
  );
  const [resolvedTitle, setResolvedTitle] = useState<string | undefined>(
    routeTitle,
  );
  const [loading, setLoading] = useState(!routeVideoUrl);
  const [error, setError] = useState<string | null>(null);

  const loadMovieDetails = useCallback(async () => {
    if (!movieId) {
      setError('Movie ID is missing.');
      setLoading(false);
      return;
    }

    if (routeVideoUrl) {
      setResolvedVideoUrl(routeVideoUrl);
      setResolvedTitle(routeTitle);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      setLoading(true);

      const movie = await api.getMovie(movieId, token);

      if (!movie.videoUrl) {
        setError('This movie does not have a video URL yet.');
        setResolvedVideoUrl(undefined);
        return;
      }

      setResolvedVideoUrl(movie.videoUrl);
      setResolvedTitle(movie.title ?? routeTitle);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load movie details.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [movieId, routeTitle, routeVideoUrl, token]);

  useEffect(() => {
    void loadMovieDetails();
  }, [loadMovieDetails]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  if (loading) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.overlayText}>Preparing player...</Text>
        </View>
      </View>
    );
  }

  if (error || !resolvedVideoUrl) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" />
        <View style={styles.centered}>
          <Ionicons name="videocam-off-outline" size={48} color={colors.textMuted} />
          <Text style={styles.errorText}>
            {error ?? 'Video URL is not available for this movie.'}
          </Text>
          <Pressable style={styles.retryButton} onPress={handleBack}>
            <Text style={styles.retryText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ActiveVideoPlayer
      uri={resolvedVideoUrl}
      title={resolvedTitle ?? 'Now Playing'}
      onBack={handleBack}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  playerContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    left: spacing.md,
    zIndex: 20,
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  backButtonPressed: {
    opacity: 0.75,
  },
  titleBar: {
    position: 'absolute',
    left: 72,
    right: spacing.lg,
    zIndex: 10,
    justifyContent: 'center',
    height: 44,
  },
  titleText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
    zIndex: 15,
  },
  overlayText: {
    color: colors.textSecondary,
    fontSize: 15,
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
    lineHeight: 22,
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
});
