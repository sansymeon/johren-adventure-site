/**
 * Default puzzle picture for each public discovery category.
 * A later admin assignment replaces one entry in `categories`.
 * A null entry uses defaultImage. This file does not write player storage.
 */
(function (global) {
  "use strict";

  var MINOU = {
    image: "/media/merchants/bistro_mine/chef_minou_916.jpg",
    imageWidth: 941,
    imageHeight: 1672
  };

  global.TURBO_CATEGORY_ART = {
    defaultImage: MINOU,
    categories: {
      railway: null,
      airport: null,
      cultural: null,
      scenic: null
    }
  };
})(window);
