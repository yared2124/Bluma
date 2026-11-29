import React, { useState } from 'react';
import { Alert, ScrollView, Share, Text, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GoldButton, Header, OutlineButton, Screen } from '../components/ui';
import { deleteProfile, exportAll, renameProfile } from '../data/repo';
import { DEFAULT_RULESET } from '../domain/rulesets';
import { useApp } from '../store/useApp';
import { colors, font, radius, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function SettingsScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Settings'>) {
  const { profile, refresh, profiles } = useApp();
  const [name, setName] = useState(profile?.displayName ?? '');

  const save = async () => {
    try {
      await renameProfile(profile!.id, name);
      await refresh();
      Alert.alert('Saved', 'Your name was updated.');
    } catch (e: any) {
      Alert.alert('Could not save', e.message);
    }
  };

  const remove = () =>
    Alert.alert('Delete this profile?', 'Past matches keep the name they were played under. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteProfile(profile!.id);
          await refresh();
          const left = useApp.getState().profiles;
          if (left[0]) await useApp.getState().select(left[0].id);
          navigation.reset({ index: 0, routes: [{ name: left.length ? 'Main' : 'Welcome' }] });
        },
      },
    ]);

  const exportData = async () => {
    try {
      await Share.share({ message: await exportAll(), title: 'Bluma data export' });
    } catch {
      Alert.alert('Export failed', 'The data could not be shared. Try again.');
    }
  };

  return (
    <Screen>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
        <Text style={font.h2}>Profile name</Text>
        <TextInput value={name} onChangeText={setName} maxLength={20} style={{ marginTop: space.sm, height: 52, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.surfaceAlt, color: colors.text, fontSize: 16 }} />
        <GoldButton title="Save name" onPress={save} style={{ marginTop: space.md }} />
        {profiles.length > 1 && (
          <OutlineButton title="Switch profile" onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] })} style={{ marginTop: space.md }} />
        )}

        <Text style={[font.h2, { marginTop: space.xl }]}>How to play</Text>
        <Card style={{ marginTop: space.sm }}>
          {DEFAULT_RULESET.explanation.map((line, i) => (
            <Text key={i} style={[font.body, { marginBottom: space.sm }]}>
              {line}
            </Text>
          ))}
        </Card>

        <Text style={[font.h2, { marginTop: space.xl }]}>Your data</Text>
        <Text style={[font.muted, { marginVertical: space.sm }]}>
          Everything is stored on this phone. Clearing app data or uninstalling Bluma deletes it unless you export it first.
        </Text>
        <OutlineButton title="Export data" onPress={exportData} />
        <OutlineButton title="Delete profile" onPress={remove} style={{ marginTop: space.md, borderColor: colors.danger }} />

        <Text style={[font.muted, { marginTop: space.xl, textAlign: 'center' }]}>Bluma 1.0.0 · Works offline</Text>
      </ScrollView>
    </Screen>
  );
}