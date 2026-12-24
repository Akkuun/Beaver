import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import type { Category } from './calc';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
// Les noms en minuscules sont des clés traduites dans i18n.ts ; les autres sont des marques.
export const DEFAULT_SOURCES: { name: string; icon: IconName; category: Category }[] = [
  { name: 'Monoprix', icon: 'cart', category: 'courses' }, { name: 'Auchan', icon: 'store', category: 'courses' }, { name: 'Franprix', icon: 'basket', category: 'courses' },
  { name: 'Amazon', icon: 'package-variant', category: 'maison' }, { name: 'Ikea', icon: 'sofa', category: 'maison' }, { name: 'Leroy Merlin', icon: 'hammer', category: 'maison' },
  { name: 'Fnac', icon: 'book-open-variant', category: 'loisirs' }, { name: 'vinyl', icon: 'album', category: 'loisirs' }, { name: 'video', icon: 'gamepad-variant', category: 'loisirs' },
  { name: 'clothes', icon: 'tshirt-crew', category: 'loisirs' }, { name: 'concert', icon: 'ticket-confirmation', category: 'loisirs' }, { name: 'train', icon: 'train', category: 'loisirs' },
  { name: 'plane', icon: 'airplane', category: 'loisirs' }, { name: 'restaurant', icon: 'silverware-fork-knife', category: 'loisirs' }, { name: 'sport', icon: 'dumbbell', category: 'loisirs' },
];
export const ICONS: IconName[] = ['cart', 'store', 'package-variant', 'book-open-variant', 'album', 'gamepad-variant', 'tshirt-crew', 'train', 'airplane', 'car', 'ticket-confirmation', 'movie-open', 'sofa', 'hammer', 'dumbbell', 'silverware-fork-knife', 'coffee', 'gift', 'pill', 'flower', 'paw', 'lipstick', 'cellphone', 'camera'];
