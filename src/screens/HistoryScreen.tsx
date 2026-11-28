import React, { useCallback, useState } from 'react';
import { FlatList, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, EmptyState, Header, Screen } from '../components/ui';
import { MatchRecord, listMatches } from '../data/repo';
import { useApp } from '../store/useApp';
import { describeMatch, timeAgo } from './ProfileScreen';
import { font, space } from '../theme/theme';
import { RootStackParamList } from '../navigation/types';

export function HistoryScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'History'>) {
  const profile = useApp((s) => s.profile);
  const [rows, setRows] = useState<MatchRecord[]>([]);
  useFocusEffect(
    useCallback(() => {
      listMatches(200, profile?.id).then(setRows);
    }, [profile]),
  );
  return (
    <Screen>
      <Header title="Match history" onBack={() => navigation.goBack()} />
      <FlatList
        data={rows}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space.lg }}
        ListEmptyComponent={<EmptyState title="No matches yet" body="Finished games are saved here, on this phone." />}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: space.sm }}>
            <Text style={font.body}>{describeMatch(item, profile?.id ?? null)}</Text>
            <Text style={font.muted}>
              {timeAgo(item.endedAt)} · {item.moves} moves · {item.mode}
              {item.resultStatus === 'resigned' ? ' · resigned' : ''}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}
