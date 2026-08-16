import { render, screen } from '@testing-library/react'
import App from './App'
import { describe, expect, it } from 'vitest'

describe('App shell', () => {
  it('shows the bill import empty state', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: '导入微信账单' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '账单管理助手' })).toBeInTheDocument()
  })
})
