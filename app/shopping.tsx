import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Share, StyleSheet, TextInput, View } from 'react-native';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Checkbox } from '../src/ui/Checkbox';
import { EmptyState } from '../src/ui/EmptyState';
import { MoreMenu } from '../src/ui/MoreMenu';
import { IconBtn, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function ShoppingScreen() {
  const { t } = useTranslation();
  const store = useStore();
  const [text, setText] = useState('');
  const items = [...store.shoppingList].sort((a, b) => Number(a.checked) - Number(b.checked));

  const add = () => {
    const parts = text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length) store.addShoppingItems(parts);
    setText('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={t('me.shopping', 'Shopping List')}
        right={
          <MoreMenu
            color={colors.textPrimary}
            items={[
              {
                label: t('shopping.share', 'Share List'),
                onPress: () => Share.share({ message: store.shoppingList.filter((i) => !i.checked).map((i) => `• ${i.text}`).join('\n') }).catch(() => {}),
              },
              {
                label: t('shopping.clearChecked', 'Remove Checked Items'),
                onPress: () => store.shoppingList.filter((i) => i.checked).forEach((i) => store.removeShoppingItem(i.id)),
              },
              {
                label: t('shopping.clearAll', 'Clear List'),
                destructive: true,
                onPress: () => store.shoppingList.forEach((i) => store.removeShoppingItem(i.id)),
              },
            ]}
          />
        }
      />
      <View style={styles.addRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('shopping.addPh', 'Add item (comma-separate several)')}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        <IconBtn name="plus-circle" size={34} color={colors.accent} onPress={add} disabled={!text.trim()} />
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        ListEmptyComponent={<EmptyState icon="cart-outline" text={t('shopping.empty', 'Your list is empty. Add items here or from any recipe or your meal plan.')} />}
        renderItem={({ item }) => (
          <Touch feedback="ripple" onPress={() => store.toggleShoppingItem(item.id)} onLongPress={() => store.removeShoppingItem(item.id)} style={styles.row}>
            <Checkbox checked={item.checked} />
            <Txt size={17} color={item.checked ? colors.textFaint : colors.textPrimary} style={[{ flex: 1, marginLeft: 16 }, item.checked && { textDecorationLine: 'line-through' }]}>
              {item.text}
            </Txt>
            <IconBtn name="close" size={20} color={colors.textMuted} box={36} onPress={() => store.removeShoppingItem(item.id)} />
          </Touch>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.divider, marginLeft: 54 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  input: { flex: 1, height: 48, borderRadius: 24, backgroundColor: '#262626', color: colors.textPrimary, fontSize: 16, paddingHorizontal: 18, marginRight: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 54 },
});
