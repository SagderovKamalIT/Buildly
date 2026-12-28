import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { radii, sizes, spacing } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, makeScreenStyles, useScreenStyles } from "../ui/screen";
import { defaultDisplayName, displayNameStorageKey, maxDisplayNameLength, normalizeDisplayName } from "./display-name";

export function ProfileIdentity({ accountId, email }: { accountId?: string; email?: string }) {
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const storageKey = displayNameStorageKey(accountId);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [name, setName] = useState(defaultDisplayName);
  const [draft, setDraft] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(
      stored => {
        if (!active) return;
        setName(normalizeDisplayName(stored ?? "") ?? defaultDisplayName);
        setLoaded(true);
      },
      () => { if (active) setError("Не удалось загрузить имя. Открой профиль ещё раз."); },
    );
    return () => { active = false; };
  }, [storageKey, loadAttempt]);

  const validName = draft === null ? null : normalizeDisplayName(draft);

  async function save() {
    if (!validName || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await AsyncStorage.setItem(storageKey, validName);
      setName(validName);
      setDraft(null);
    } catch {
      setError("Не удалось сохранить имя. Попробуй ещё раз.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={local.section}>
      <View style={local.identity}>
        <View style={local.avatarSlot}>
          <Image accessible={false} source={require("../../assets/avatar.png")} resizeMode="contain" style={local.avatar} />
        </View>
        <View style={local.details}>
          <Text style={local.name}>{loaded ? name : error ? defaultDisplayName : "Загрузка имени…"}</Text>
          <Text style={styles.muted}>{email ?? "Гостевой профиль"}</Text>
        </View>
      </View>
      {loaded && draft === null && (
        <Pressable accessibilityRole="button" onPress={() => setDraft(name)} style={local.edit}>
          <Text style={styles.actionLabel}>Изменить имя</Text>
        </Pressable>
      )}
      {draft !== null && (
        <View style={styles.card}>
          <Text style={styles.actionLabel}>Имя в профиле</Text>
          <TextInput accessibilityLabel="Имя в профиле" value={draft} onChangeText={setDraft}
            maxLength={maxDisplayNameLength} editable={!saving} returnKeyType="done"
            onSubmitEditing={() => void save()} style={[styles.card, styles.input]} />
          <Action label={saving ? "Сохраняем…" : "Сохранить"} disabled={!validName || saving} onPress={() => void save()} />
          <Pressable accessibilityRole="button" disabled={saving} onPress={() => { setDraft(null); setError(""); }}
            style={local.cancel}>
            <Text style={styles.actionLabel}>Отмена</Text>
          </Pressable>
        </View>
      )}
      {!!error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
      {!loaded && !!error && (
        <Action label="Повторить загрузку имени" onPress={() => { setError(""); setLoadAttempt(attempt => attempt + 1); }} />
      )}
    </View>
  );
}

const useLocalStyles = themedStyles(colors => {
  const styles = makeScreenStyles(colors);
  return StyleSheet.create({
    section: { gap: spacing.headerGap },
    identity: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap },
    avatarSlot: { width: 56, height: 56, borderRadius: radii.button, backgroundColor: colors.warmSurface, alignItems: "center", justifyContent: "center" },
    avatar: { width: sizes.featureIcon, height: sizes.featureIcon },
    details: { flex: 1, minWidth: 0, gap: 3 },
    name: { ...styles.subtitle },
    edit: { minHeight: sizes.buttonHeight, alignSelf: "flex-start", justifyContent: "center" },
    cancel: { minHeight: sizes.buttonHeight, justifyContent: "center", alignItems: "center" },
  });
});
