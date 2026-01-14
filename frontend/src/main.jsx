import { createRoot } from 'react-dom/client'
import { MantineProvider } from '@mantine/core';
import { RouterProvider } from "react-router";
import '@mantine/core/styles.css';
import '@mantine/charts/styles.css';
import { router } from './router/routes';

createRoot(document.getElementById('root')).render(
  <MantineProvider>
    <RouterProvider router={router} />
  </MantineProvider>
)
