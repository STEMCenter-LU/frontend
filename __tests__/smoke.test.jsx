import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

function SmokeTestComponent() {
  return <div>Marketplace Testing Active</div>
}

test('renders smoke test message', () => {
  render(<SmokeTestComponent />)
  expect(screen.getByText('Marketplace Testing Active')).toBeInTheDocument()
})