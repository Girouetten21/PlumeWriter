import React from 'react';
import { Navigate } from 'react-router-dom';

export default function AnalyticsPage() {
  return <Navigate to="/?tab=analytics" replace />;
}
