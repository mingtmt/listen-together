import type { ThemeDefinition } from '../types';
import Layout from './Layout';
import Library from './Library';
import Login from './Login';
import PlaylistDetail from './PlaylistDetail';
import Playlists from './Playlists';
import Room from './Room';
import Rooms from './Rooms';
import Settings from './Settings';

/**
 * Plain, complete reference implementation of the theme contract (no id/meta:
 * real themes spread this and add their own meta, or replace pieces).
 */
export const basicComponents: Pick<ThemeDefinition, 'Layout' | 'pages'> = {
  Layout,
  pages: { Login, Library, Playlists, PlaylistDetail, Rooms, Room, Settings },
};
