import type { ThemeDefinition } from '../types';
import { meta } from './meta';
import Layout from './shell/Layout';
import Library from './pages/Library';
import Login from './pages/Login';
import PlaylistDetail from './pages/PlaylistDetail';
import Playlists from './pages/Playlists';
import Room from './pages/Room';
import Rooms from './pages/Rooms';
import Settings from './pages/Settings';
import './styles.css';

const theme: ThemeDefinition = {
  ...meta,
  Layout,
  pages: { Login, Library, Playlists, PlaylistDetail, Rooms, Room, Settings },
};

export default theme;
