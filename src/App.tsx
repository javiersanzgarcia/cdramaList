import { AppView } from '@/pages/AppView'
import { useAppController } from '@/hooks/useAppController'

const App = () => {
  const controller = useAppController()

  return <AppView controller={controller} />
}

export default App
