import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AVATAR_KEYS, Avatar, Card, GoldButton, OutlineButton, Screen } from '../components/ui';
import { useApp } from '../store/useApp';
import { validateName } from '../data/repo';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function WelcomeScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Welcome'>) {
  const { profiles, create, select } = useApp();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<string>('a1');
  const [error, setError] = useState<string | null>(null);

  const submit = async (n: string) => {
    const err = validateName(n);
    if (err) return setError(err);
    try {
      await create(n, avatar);
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert('Could not create profile', e.message);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
        <Text style={[font.title, { marginTop: space.xl }]}>Welcome to Bluma</Text>
        <Text style={[font.muted, { marginTop: space.sm }]}>
          Your profile lives on this phone only. It is not an online account and does not move to other devices.
        </Text>

        {profiles.length > 0 && (
          <View style={{ marginTop: space.xl }}>
            <Text style={font.h2}>Choose a profile</Text>
            {profiles.map((p) => (
              <Pressable
                key={p.id}
                onPress={async () => {
                  await select(p.id);
                  navigation.replace('Main');
                }}
                style={s.row}
                accessibilityRole="button"
                accessibilityLabel={`Use profile ${p.displayName}`}
              >
                <Avatar name={p.displayName} avatarKey={p.avatarKey} />
                <Text style={[font.body, { marginLeft: space.md }]}>{p.displayName}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Card style={{ marginTop: space.xl }}>
          <Text style={font.h2}>New profile</Text>
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError(null);
            }}
            placeholder="Display name"
            placeholderTextColor={colors.textMuted}
            style={s.input}
            maxLength={20}
            accessibilityLabel="Display name"
          />
          {error && <Text style={{ color: colors.danger, marginTop: space.xs }}>{error}</Text>}
          <View style={s.avatars}>
            {AVATAR_KEYS.map((k) => (
              <Pressable
                key={k}
                onPress={() => setAvatar(k)}
                accessibilityRole="button"
                accessibilityLabel={`Avatar ${k}`}
                style={[s.avatarPick, avatar === k && s.avatarOn]}
              >
                <Avatar name={name || 'B'} avatarKey={k} size={40} />
              </Pressable>
            ))}
          </View>
          <GoldButton title="Create profile" onPress={() => submit(name)} style={{ marginTop: space.md }} />
        </Card>

        <OutlineButton title="Continue as guest" onPress={() => submit('Guest')} style={{ marginTop: space.md }} />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: space.sm },
  input: {
    marginTop: space.md,
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    fontSize: 16,
  },
  avatars: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md },
  avatarPick: { padding: 3, borderRadius: 30, borderWidth: 2, borderColor: 'transparent' },
  avatarOn: { borderColor: colors.goldLight },
});
