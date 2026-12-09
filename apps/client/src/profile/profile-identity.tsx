import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, radii, spacing } from "../theme/tokens";
import { Action, styles } from "../ui/screen";
import { defaultDisplayName, maxDisplayNameLength, normalizeDisplayName } from "./display-name";

const storageKey = "buildly.displayName.v1";

export function ProfileIdentity() {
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
  }, []);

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
          <Image source={require("../../assets/avatar.png")} resizeMode="contain" style={local.avatar} />
        </View>
        <View style={local.details}>
          <Text style={local.name}>{name}</Text>
          <Text style={local.accent}>Новичок</Text>
        </View>
        {loaded && draft === null && (
          <Pressable accessibilityRole="button" onPress={() => setDraft(name)} style={local.edit}>
            <Text style={local.editLabel}>Редактировать</Text>
          </Pressable>
        )}
      </View>
      {draft !== null && (
        <View style={styles.card}>
          <Text style={local.name}>Имя в профиле</Text>
          <TextInput accessibilityLabel="Имя в профиле" value={draft} onChangeText={setDraft}
            maxLength={maxDisplayNameLength} editable={!saving} returnKeyType="done"
            onSubmitEditing={() => void save()} style={[styles.card, styles.input]} />
          <Action label={saving ? "Сохраняем…" : "Сохранить"} disabled={!validName || saving} onPress={() => void save()} />
          <Pressable accessibilityRole="button" disabled={saving} onPress={() => { setDraft(null); setError(""); }}
            style={local.cancel}>
            <Text style={local.name}>Отмена</Text>
          </Pressable>
        </View>
      )}
      {!!error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
    </View>
  );
}

const local = StyleSheet.create({
  section: { gap: spacing.headerGap },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.headerGap },
  avatarSlot: { width: 75, height: 75, borderRadius: radii.button, backgroundColor: colors.warmSurface, alignItems: "center", justifyContent: "center" },
  avatar: { width: 52, height: 64 },
  details: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: colors.text, fontWeight: "700", fontSize: 14 },
  accent: { color: colors.accent, fontSize: 13 },
  edit: { minHeight: 44, justifyContent: "center" },
  editLabel: { borderWidth: 1, borderColor: colors.textMuted, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, color: colors.text, fontSize: 10 },
  cancel: { minHeight: 44, justifyContent: "center", alignItems: "center" },
});
