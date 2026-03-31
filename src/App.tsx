/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StudyProvider } from './context/StudyContext';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { Toaster } from 'sonner';

export default function App() {
  return (
    <StudyProvider>
      <div className="min-h-screen bg-gray-50 text-gray-900 selection:bg-blue-200 dark:bg-gray-950 dark:text-gray-50 dark:selection:bg-blue-900">
        <Header />
        <Dashboard />
        <Toaster position="bottom-center" richColors />
      </div>
    </StudyProvider>
  );
}
