import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  it('adds a stream URL and displays it in the library', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /add url/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /media url/i }), {
      target: { value: 'https://example.com/sample-video.mp4' },
    });
    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: 'Sample Clip' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add media/i }));

    expect(screen.getAllByText('Sample Clip').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('region', { name: /video player/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /video \(1\)/i })).toBeInTheDocument();
  });

  it('creates a playlist and filters tabs', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /playlists \(0\)/i }));
    fireEvent.change(screen.getByPlaceholderText(/new playlist name/i), {
      target: { value: 'Road Trip' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

    expect(screen.getByRole('button', { name: /road trip \(0\)/i })).toBeInTheDocument();
  });
});
