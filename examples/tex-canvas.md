Several disciplines use different visual conventions for the same idea of structure. In this commuting square, following the top arrow and then the right arrow gives the same map as following the left arrow and then the bottom arrow.

```stem-sheet
{
  "blocks": [
    {
      "type": "pair",
      "text": "Here the equality is $h\\circ f=i\\circ g$. Check the labels along each path.",
      "visual": {
        "type": "tikz",
        "alt": "A commuting square with horizontal maps f and i and vertical maps g and h.",
        "source": "\\usepackage{tikz-cd}\n\\begin{document}\n\\begin{tikzcd} A \\arrow[r,\"f\"] \\arrow[d,\"g\"'] & B \\arrow[d,\"h\"] \\\\ C \\arrow[r,\"i\"'] & D \\end{tikzcd}\n\\end{document}"
      }
    }
  ]
}
```

The line diagram for ethanol shows the hydroxyl group at the end of a two-carbon chain. Open the figure beside the text to keep it in view while reading the other examples.

```canvas-object
{
  "schema": 1,
  "op": "create",
  "key": "ethanol",
  "renderer": "tikz",
  "title": "Ethanol",
  "summary": "An ethanol structure drawn with Chemfig.",
  "props": {
    "source": "\\usepackage{chemfig}\n\\begin{document}\n\\chemfig{H_3C-CH_2-OH}\n\\end{document}"
  }
}
```

For spatial geometry, a projection can still show all three positive axes. The choice of viewing angle controls how far apart they appear.

```tikz
% alt: Three projected axes labeled x, y, and z.
\usepackage{tikz-3dplot}
\begin{document}
\tdplotsetmaincoords{70}{110}
\begin{tikzpicture}[tdplot_main_coords]
\draw[->] (0,0,0)--(1,0,0) node[below] {$x$};
\draw[->] (0,0,0)--(0,1,0) node[right] {$y$};
\draw[->] (0,0,0)--(0,0,1) node[above] {$z$};
\end{tikzpicture}
\end{document}
```
