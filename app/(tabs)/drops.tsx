import { useIsWideLandscape } from '@/hooks/useIsWide';
import WallScreen from '@/components/slab/WallScreen';
import DuoHome from '@/components/DuoHome';
import DropsList from '@/components/DropsList';

export default function DropsScreen() {
  const split = useIsWideLandscape();

  if (split) {
    return <DuoHome initialRight="drops" />;
  }

  return (
    <WallScreen>
      <DropsList />
    </WallScreen>
  );
}
