import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';

import { MODAL_BACKDROP, useModalCard } from '@/components/modal-card';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { Icon } from '@/components/icon';

/**
 * Our own explanation, shown as a card in the middle of the screen over the
 * dimmed page, just before the phone's own permission prompt (whose look is
 * the system's and can't be changed). It is the only chance to say why, and a
 * "Not now" here costs nothing: the system prompt can be shown only once, so it
 * is not spent on someone who isn't ready.
 */
export function NotificationPrimer({
  visible,
  forClub,
  busy,
  outcome,
  onAllow,
  onLater,
  onOpenSettings,
}: {
  visible: boolean;
  /** A club was chosen: the wording talks about it. */
  forClub: boolean;
  busy: boolean;
  outcome: 'blocked' | 'failed' | null;
  onAllow: () => void;
  onLater: () => void;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  const modalCard = useModalCard();
  const blocked = outcome === 'blocked';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onLater}>
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={[styles.card, modalCard]}>
          <View style={styles.bell} accessibilityElementsHidden importantForAccessibility="no">
            <Icon name="bell" size={24} color="#fff" solid />
          </View>
          <ThemedText type="subtitle" style={styles.title} accessibilityRole="header">
            {t(forClub ? 'notifications.primer.title' : 'notifications.primer.titleNoClub')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
            {t(forClub ? 'notifications.primer.body' : 'notifications.primer.bodyNoClub')}
          </ThemedText>
          {blocked && <ThemedText style={styles.body}>{t('notifications.primer.blocked')}</ThemedText>}
          {outcome === 'failed' && <ThemedText style={styles.body}>{t('matches.error')}</ThemedText>}

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={blocked ? onOpenSettings : onAllow}
            style={[styles.primary, busy && { opacity: 0.6 }]}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.primaryText}>
                {blocked ? t('notifications.primer.openSettings') : t('notifications.primer.allow')}
              </ThemedText>
            )}
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={onLater} style={styles.secondary}>
            <ThemedText type="small" themeColor="textSecondary">
              {t('notifications.primer.later')}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: MODAL_BACKDROP,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  // Colour, edge and shadow come from useModalCard, so every modal matches; the padding is snug.
  card: {
    width: '100%',
    maxWidth: 340,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
  bell: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 45, 85, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  title: { fontSize: 20, lineHeight: 26, textAlign: 'center' },
  body: { textAlign: 'center', lineHeight: 18 },
  primary: {
    alignSelf: 'stretch',
    minHeight: 42,
    marginTop: Spacing.two,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  secondary: { alignSelf: 'stretch', minHeight: 40, alignItems: 'center', justifyContent: 'center' },
});
