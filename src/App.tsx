import { AppView } from '@/app/components/AppView'
import { useAppController } from '@/app/useAppController'

const App = () => {
  const controller = useAppController()

  return <AppView controller={controller} />
}

export default App
