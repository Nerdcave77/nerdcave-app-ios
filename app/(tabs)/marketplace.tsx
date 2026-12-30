import { useIsWideLandscape } from '@/hooks/useIsWide';
import WallScreen from '@/components/slab/WallScreen';
import DuoHome from '@/components/DuoHome';
import MarketList from '@/components/MarketList';

export default function MarketplaceScreen() {
  const split = useIsWideLandscape();

  if (split) {
    return <DuoHome initialRight="market" />;
  }

  return (
    <WallScreen>
      <MarketList />
    </WallScreen>
  );
}
