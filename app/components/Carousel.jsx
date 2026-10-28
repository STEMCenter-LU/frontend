'use client'
import CarouselImage from './CarouselImage'
import { useState } from 'react';
export default function Carousel({images}){
  const [index, setIndex] = useState(0);
  const [animation, setAnimation] = useState("");
  
if(images.length === 0){
  return null;
}

  function forward(){
    if(index === images.length-1){
      setIndex(0);
      
      
    }else{
      setIndex(i => i + 1);
      
    }
    setAnimation("fade-right");
    
    
  }
  
  function backward(){
    if(index > 0){
      setIndex(i => i - 1);
    }else{
      setIndex(images.length - 1);
      
    }
    setAnimation("fade-left");
  }
  
  return (
    <>
      <CarouselImage
      url={images[index]} animationType={animation} key={index}/>
      
      <button onClick={backward}>prev</button>
      <button onClick={forward}>next</button>
    </>
    
  )
  
}