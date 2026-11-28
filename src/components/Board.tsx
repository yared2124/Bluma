import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Board as BoardT, Move, Pos } from '../domain/types';
import { samePos } from '../domain/engine';
import { colors } from '../theme/theme';

interface Props {
  board: BoardT;
  size: number; // pixel width of the whole board
  selected: Pos | null;
  destinations: Pos[];
  lastMove: Move | null;
  hint: Move | null;
  disabled?: boolean;
  onPress: (p: Pos) => void;
}

export function BoardView({ board, size, selected, destinations, lastMove, hint, disabled, onPress }: Props) {
  const n = board.length;
  const cell = size / n;
  return (
    <View style={[s.frame, { width: size + 8, height: size + 8 }]}>
      {board.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {row.map((piece, c) => {
            const pos = { row: r, col: c };
            const isSel = !!selected && samePos(selected, pos);
            const isDest = destinations.some((d) => samePos(d, pos));
            const isLast = !!lastMove && (samePos(lastMove.from, pos) || samePos(lastMove.to, pos));
            const isHint = !!hint && (samePos(hint.from, pos) || samePos(hint.to, pos));
            const label = piece
              ? `${piece.side} ${piece.king ? 'king' : 'piece'}, row ${r + 1} column ${c + 1}`
              : `Empty square, row ${r + 1} column ${c + 1}${isDest ? ', legal move' : ''}`;
            return (
              <Pressable
                key={c}
                disabled={disabled}
                onPress={() => onPress(pos)}
                accessibilityLabel={label}
                style={[
                  s.cell,
                  { width: cell, height: cell, backgroundColor: (r + c) % 2 ? colors.boardDark : colors.boardLight },
                  isLast && s.last,
                  isHint && s.hint,
                  isSel && s.selected,
                ]}
              >
                {piece && (
                  <View
                    style={[
                      s.piece,
                      {
                        width: cell * 0.78,
                        height: cell * 0.78,
                        borderRadius: cell,
                        backgroundColor: piece.side === 'light' ? colors.pieceLight : colors.pieceDark,
                        borderColor: piece.side === 'light' ? colors.pieceLightEdge : colors.pieceDarkEdge,
                      },
                    ]}
                  >
                    {piece.king && (
                      <Text
                        style={{
                          fontSize: cell * 0.46,
                          color: piece.side === 'light' ? '#6B4A12' : colors.gold,
                          fontWeight: '900',
                        }}
                      >
                        ♛
                      </Text>
                    )}
                  </View>
                )}
                {isDest && (
                  <View
                    style={[s.dot, { width: cell * (piece ? 0.9 : 0.34), height: cell * (piece ? 0.9 : 0.34), borderRadius: cell }]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { padding: 4, backgroundColor: '#3A2412', borderRadius: 10, borderWidth: 2, borderColor: colors.goldDeep },
  cell: { alignItems: 'center', justifyContent: 'center' },
  last: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  hint: { borderWidth: 3, borderColor: colors.blue },
  selected: { borderWidth: 4, borderColor: colors.goldLight },
  piece: { borderWidth: 3, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  dot: { position: 'absolute', backgroundColor: 'rgba(15,61,42,0.55)', borderWidth: 2, borderColor: '#0F3D2A' },
});
