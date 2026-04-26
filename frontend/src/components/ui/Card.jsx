import React from 'react';

export function Card({ className = '', children }) {
  return <div className={`bg-white border rounded-2xl shadow-soft ${className}`}>{children}</div>;
}

export function CardHeader({ className = '', children }) {
  return <div className={`p-5 border-b ${className}`}>{children}</div>;
}

export function CardBody({ className = '', children }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}

export function CardTitle({ className = '', children }) {
  return <div className={`text-lg font-semibold text-slate-900 ${className}`}>{children}</div>;
}

export function CardSubtitle({ className = '', children }) {
  return <div className={`text-sm text-slate-600 ${className}`}>{children}</div>;
}
