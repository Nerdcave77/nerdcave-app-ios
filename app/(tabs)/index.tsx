import { useIsWideLandscape } from '@/hooks/useIsWide';
import WallScreen from '@/components/slab/WallScreen';
import DuoHome from '@/components/DuoHome';
import FeedList from '@/components/FeedList';

export default function FeedScreen() {
  const split = useIsWideLandscape();

  if (split) {
    return <DuoHome initialRight="market" />;
  }

  return (
    <WallScreen>
      <FeedList />
    </WallScreen>
  );
}
