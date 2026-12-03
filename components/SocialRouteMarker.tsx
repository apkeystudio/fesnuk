type SocialRoute =
  | 'home'
  | 'login'
  | 'events'
  | 'feed'
  | 'friends'
  | 'groups'
  | 'marketplace'
  | 'memories'
  | 'messenger'
  | 'pages'
  | 'profile'
  | 'saved'
  | 'watch';

export default function SocialRouteMarker({ route }: { route: SocialRoute }) {
  return <span hidden data-social-route={route} />;
}
