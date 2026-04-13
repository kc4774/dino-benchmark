import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ROUTE_PATHS } from '@/lib/index';
import Home from '@/pages/Home';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <Routes>
          <Route path={ROUTE_PATHS.HOME} element={<Home />} />
        </Routes>
      </Router>
    </MotionConfig>
  );
}
