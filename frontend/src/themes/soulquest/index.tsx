import type { ThemeDefinition } from '../types';
import Layout from './Layout';
import Library from './Library';
import Login from './Login';
import PlaylistDetail from './PlaylistDetail';
import Playlists from './Playlists';
import Room from './Room';
import Rooms from './Rooms';
import Settings from './Settings';
import { meta } from './meta';
import './styles.css';

const theme: ThemeDefinition = {
  ...meta,
  Layout,
  pages: { Login, Library, Playlists, PlaylistDetail, Rooms, Room, Settings },
};

export default theme;
