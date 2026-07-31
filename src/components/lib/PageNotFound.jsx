import {useLocation} from 'react-router-dom';
import { useQuery } from '@tanstack/react-query'

export default function PageNotFound({}) {
  const location = useLocation()
  const pageName = location.pathname.substring(1);

  const { data: authData, isFetched } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      try{
        return {user, isAutheticated: true}
      } catch (err) {
        return {user:null, isAutheticated: false}
      }
    }
  });

  return (
    <div></div>
  )

}