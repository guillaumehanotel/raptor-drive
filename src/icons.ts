import back from '@tabler/icons/outline/arrow-back-up.svg?raw';
import camera from '@tabler/icons/outline/camera.svg?raw';
import help from '@tabler/icons/outline/help.svg?raw';
import play from '@tabler/icons/filled/player-play.svg?raw';
import settings from '@tabler/icons/outline/settings.svg?raw';
import tool from '@tabler/icons/outline/tool.svg?raw';
import video from '@tabler/icons/outline/video.svg?raw';
import volume from '@tabler/icons/outline/volume.svg?raw';

const ICONS: Record<string, string> = { back, camera, help, play, settings, tool, video, volume };

/** Fills every `data-icon` of the page. */
export function drawIcons(): void {
  for (const place of Array.from(document.querySelectorAll<HTMLElement>('[data-icon]'))) {
    place.innerHTML = ICONS[place.dataset.icon!];
    place.ariaHidden = 'true';
  }
}
