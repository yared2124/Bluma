import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GoldButton, Header, Screen } from '../components/ui';
import { createTournament } from '../data/repo';
import { validateParticipants } from '../domain/bracket';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function CreateTournamentScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'CreateTournament'>) {
  const [name, setName] = useState('');
  const [players, setPlayers] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const list = players.split('\n').map((x) => x.trim()).filter(Boolean);
    const err = !name.trim() ? 'Give the tournament a name.' : validateParticipants(list);
    if (err) return setError(err);
    try {
      const id = await createTournament(name, list);
      navigation.replace('TournamentBracket', { id });
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <Screen>
      <Header title="New tournament" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
        <Text style={font.h2}>Name</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Bluma Championship" placeholderTextColor={colors.textMuted} style={s.input} />
        <Text style={[font.h2, { marginTop: space.lg }]}>Players</Text>
        <Text style={font.muted}>One name per line, 2 to 32 players. The order sets the seeding, and top seeds get byes.</Text>
        <TextInput
          value={players}
          onChangeText={setPlayers}
          multiline
          placeholder={'Yared\nSelam\nMulu\nZewdu'}
          placeholderTextColor={colors.textMuted}
          style={[s.input, { height: 200, textAlignVertical: 'top', paddingTop: space.md }]}
        />
        {error && <Text style={{ color: colors.danger, marginTop: space.sm }}>{error}</Text>}
        <GoldButton title="Create bracket" onPress={submit} style={{ marginTop: space.lg }} />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  input: {
    marginTop: space.sm,
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    fontSize: 16,
  },
});
