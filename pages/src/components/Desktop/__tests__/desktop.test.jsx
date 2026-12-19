import { fireEvent, render, screen, within } from '@testing-library/react';
import Terminal from '../../Terminal';
import projects from '@assets/data/content/projects.json';

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const front = () => screen.getByRole('banner').querySelector('.desk-active').textContent;

beforeEach(() => {
  localStorage.clear();
  render(<Terminal />);
});

test('the Dock uses native icons in order and keeps the same player and terminal across window switches', () => {
  const dock = within(screen.getByRole('group', { name: 'Dock' }));
  const ids = ['finder', 'preview', 'contacts', 'terminal', 'music', 'settings'];
  expect(dock.getAllByRole('button').map(icon => icon.querySelector('img').getAttribute('src')))
    .toEqual(ids.map(id => `/images/mac-${id}.png`));

  const input = screen.getByLabelText('Terminal input');
  fireEvent.change(input, { target: { value: 'pending' } });
  click('Open Music');
  const player = screen.getByTitle('TOMORROW X TOGETHER on Spotify');
  expect(player.src).toContain('open.spotify.com/embed/artist/0ghlgldX5Dd6720Q3qFyQB');
  click('Open Contacts');
  expect(front()).toBe('Contacts');
  const contacts = within(screen.getByRole('region', { name: 'Contacts' }));
  expect(contacts.getByRole('link', { name: /@/ }).href).toMatch(/^mailto:/);
  fireEvent.pointerDown(screen.getByRole('region', { name: 'Music' }));
  expect(front()).toBe('Music');
  click('Minimize Music');
  expect(front()).toBe('Contacts');
  click('Restore Music');
  click('Focus terminal');
  expect(input).toHaveFocus();
  expect(input).toHaveValue('pending');
  expect(screen.getByTitle(player.title)).toBe(player);
  click('Focus Music');
  click('Close Music');
  expect(player).not.toBeInTheDocument();
  expect(front()).toBe('Terminal');
});

test('Finder searches projects, opens details and keeps the selection across minimization', () => {
  const project = projects[0];
  click('Hongzhe X.');
  click('Browse Projects');
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'not a project' } });
  expect(screen.getByText('No matching projects')).toBeInTheDocument();
  fireEvent.change(search, { target: { value: project.name.toUpperCase() } });
  fireEvent.click(screen.getByRole('button', { name: project.name }), { detail: 1 });
  expect(screen.getByText(project.summary)).toBeInTheDocument();
  click('Open');
  expect(screen.getByRole('link', { name: /case study/ })).toHaveAttribute('href', `/#/projects/${project.slug}`);
  click('Window');
  click('Minimize');
  expect(front()).toBe('Terminal');
  click('Restore Finder');
  expect(screen.getByRole('link', { name: /Source on GitHub/ })).toHaveAttribute('href', project.repo);
  click('Back to projects');
  fireEvent.doubleClick(screen.getByRole('button', { name: project.name }));
  expect(screen.getByText(project.caseStudy.decision)).toBeInTheDocument();
  click('Projects');
  click('Contacts');
  expect(front()).toBe('Contacts');
  click('Window');
  click('Close Window');
  expect(front()).toBe('Finder');
});

test('the name and Window menus dismiss and preferences persist', () => {
  click('Hongzhe X.');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Hongzhe X.' })).toHaveFocus();
  click('Window');
  fireEvent.pointerDown(document.body);
  expect(screen.getByRole('button', { name: 'Window' })).toHaveAttribute('aria-expanded', 'false');
  click('Window');
  fireEvent.blur(window);
  expect(screen.getByRole('button', { name: 'Window' })).toHaveAttribute('aria-expanded', 'false');
  click('Hongzhe X.');
  click('About Hongzhe Xie');
  expect(front()).toBe('Contacts');
  click('Window');
  click('System Settings');
  const wallpaper = within(screen.getByRole('group', { name: 'Wallpaper' }));
  const options = wallpaper.getAllByRole('button');
  expect(options.map(button => button.textContent)).toEqual(['By the pond', 'Yeonjun', 'Jeonghan']);
  expect(options[0]).toHaveAttribute('aria-pressed', 'true');
  for (const button of options.slice(1)) {
    fireEvent.click(button);
    expect(wallpaper.getByRole('button', { pressed: true })).toBe(button);
    const id = button.textContent.toLowerCase();
    expect(localStorage.getItem('desktop-wallpaper')).toBe(id);
    expect(button.closest('.t-workspace')).toHaveAttribute('data-wallpaper', id);
  }
  fireEvent.click(screen.getByRole('switch', { name: '24-hour time' }));
  expect(localStorage.getItem('desktop-clock')).toBe('24');
  expect(screen.getByRole('time').textContent).not.toMatch(/AM|PM/);
});

test('wallpaper waits for load, drops superseded requests and keeps overlapping fades intact', () => {
  click('Open System Settings');
  const layers = () => Array.from(document.querySelectorAll('.desk-wallpaper'));
  const images = () => layers().map(layer => layer.dataset.image);
  const loaded = layer => fireEvent.load(layer.querySelector('img'));

  click('Yeonjun');
  const pending = layers()[1];
  expect(pending).toHaveAttribute('data-ready', 'false');
  click('By the pond');
  loaded(pending);
  expect(images()).toEqual(['pond']);

  click('Jeonghan');
  const middle = layers()[1];
  loaded(middle);
  expect(middle).toHaveAttribute('data-ready', 'true');
  click('Yeonjun');
  const last = layers()[2];
  loaded(last);
  expect(images()).toEqual(['pond', 'jeonghan', 'yeonjun']);
  fireEvent.animationEnd(middle);
  expect(images()).toEqual(['jeonghan', 'yeonjun']);
  fireEvent.animationEnd(last);
  click('Yeonjun');
  expect(images()).toEqual(['yeonjun']);
});
