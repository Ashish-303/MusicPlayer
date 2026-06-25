import React from 'react';
import NormalPlayer from './NormalPlayer';
import VinylPlayer from './VinylPlayer';

export default function Player(props) {
  const { settings } = props;
  
  if (settings.playerSkin === 'retro') {
    return <VinylPlayer {...props} />;
  }
  
  return <NormalPlayer {...props} />;
}
