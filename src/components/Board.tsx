import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Board as BoardT, Move, Pos } from '../domain/types';
import { samePos } from '../domain/engine';
import { colors } from '../theme/theme';

interface Props {
  board: BoardT;
  size: number; // pixel width of the whole board
  selected: Pos | null;
  destinations: Pos[];
  /** Pieces the selected piece would capture (shown with a terracotta border). */
  captureTargets?: Pos[];
  lastMove: Move | null;
  hint: Move | null;
  disabled?: boolean;
  onPress: (p: Pos) => void;
}

function Crown({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 18 L3 8 L8 12 L12 5 L16 12 L21 8 L20 18 Z" fill={color} />
    </Svg>
  );
}

export function BoardView({ board, size, selected, destinations, captureTargets = [], lastMove, hint, disabled, onPress }: Props) {
  const n = board.length;
  const cell = size / n;
  return (
    <View style={[s.frame, { width: size + 16, height: size + 16 }]}>
      {board.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {row.map((piece, c) => {
            const pos = { row: r, col: c };
            const isSel = !!selected && samePos(selected, pos);
            const isDest = destinations.some((d) => samePos(d, pos));
            const isTarget = captureTargets.some((d) => samePos(d, pos));
            const isLast = !!lastMove && (samePos(lastMove.from, pos) || samePos(lastMove.to, pos));
            const isHint = !!hint && (samePos(hint.from, pos) || samePos(hint.to, pos));
            const label = piece
              ? `${piece.side} ${piece.king ? 'king' : 'piece'}, row ${r + 1} column ${c + 1}`
              : `Empty square, row ${r + 1} column ${c + 1}${isDest ? ', legal move' : ''}`;
            const light = piece?.side === 'light';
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
                  isTarget && s.target,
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
                        backgroundColor: light ? colors.pieceLight : colors.pieceDark,
                        borderColor: light ? colors.pieceLightEdge : colors.pieceDarkEdge,
                      },
                    ]}
                  >
                    <View
                      style={{
                        position: 'absolute',
                        width: cell * 0.48,
                        height: cell * 0.48,
                        borderRadius: cell,
                        borderWidth: 1.5,
                        borderColor: light ? colors.pieceLightEdge : colors.pieceDarkEdge,
                      }}
                    />
                    {piece.king && <Crown size={cell * 0.38} color={colors.gold} />}
                  </View>
                )}
                {isDest && <View style={[s.dot, { width: cell * 0.34, height: cell * 0.34, borderRadius: cell }]} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { padding: 8, backgroundColor: '#3E2616', borderRadius: 14 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  last: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)' },
  hint: { borderWidth: 3, borderColor: colors.goldLight },
  target: { borderWidth: 3, borderColor: colors.danger },
  selected: { borderWidth: 3, borderColor: colors.gold },
  piece: { borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  dot: { position: 'absolute', backgroundColor: 'rgba(224,160,48,0.55)', borderWidth: 2, borderColor: colors.gold },
});
