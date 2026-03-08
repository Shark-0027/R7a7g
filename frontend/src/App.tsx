import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ChatPage from './pages/ChatPage';
import KnowledgeBasePage from './pages/KnowledgeBasePage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout><ChatPage /></Layout>} />
        <Route path="/kb" element={<Layout><KnowledgeBasePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;