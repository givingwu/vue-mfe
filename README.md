<p align="center"><a href="https://www.npmjs.com/package/vue-mfe" target="_blank" rel="noopener noreferrer"><img width="200" src="./docs/.vuepress/public/images/mfe-logo.png" alt="VueMfe logo"></a></p>

<p align="center">
  <a href="https://npmcharts.com/compare/vue-mfe?minimal=true"><img src="https://img.shields.io/npm/dm/vue-mfe.svg" alt="Downloads"></a>
  <a href="https://www.npmjs.com/package/vue-mfe"><img src="https://img.shields.io/npm/v/vue-mfe.svg" alt="Version"></a>
  <a href="https://github.com/996icu/996.ICU/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-Anti%20996-blue.svg" alt="License"></a>
  <br>
</p>

# VueMfe

✨😊 A micro-frontend solution based on Vue.js.

```bash
___________
| | |__ |__
| | |   |__
```

## Architecture

[快速实现一个基于 Vue.js 的微前端应用](https://www.cnblogs.com/givingwu/p/12900255.html)

![vue-mfe-architecture](docs/.vuepress/public/images/vue-mfe-architecture.png)

## Documentation

Docs are available at https://vue-mfe.netlify.com/ - I am still working on refining it and contributions are welcome!

### 子应用开发流程

每个子应用都依赖主应用提供的运行时。主应用负责动态装载子应用，子应用项目仍需启动前端开发服务。

1. 编写主应用，用 `VueMfe.createApp` 配置路由和资源映射。
2. 发布主应用，供子应用安装。
3. 创建子应用，用 `VueMfe.createSubApp` 声明路由前缀和路由表。
4. 在子应用项目中安装已发布的主应用作为依赖。
5. 将子应用开发环境的 webpack 入口指向主应用的入口文件。
6. 启动子应用的前端开发服务，此时浏览器运行的是主应用。
7. 主应用根据访问的路由前缀，从 `resources` 加载对应的子应用。
8. 在浏览器中确认页面已加载，开始开发和调试子应用。

本地调试时，在第 1 步的 `resources` 中把路由前缀映射到子应用的本地入口。以下示例使用主应用已有的 Vue Router 实例 `router`，导入路径相对于主应用入口文件。

```js
import VueMfe from 'vue-mfe'

VueMfe.createApp({
  router,
  resources: {
    demo: () => import('../../sub-app-demo/main')
  }
})
```

访问 `/demo` 时，主应用会加载本地的 `demo` 子应用。

### 跨应用懒加载组件

假设 SubApp1 需要使用 SubApp2 的 `LazyComponent`。先在 SubApp2 的入口中通过 `components` 显式暴露组件，用动态导入按需加载它。

```js
import VueMfe from 'vue-mfe'
import routes from './router/routes'

export default VueMfe.createSubApp({
  prefix: 'SubApp2',
  routes,
  components: {
    LazyComponent: () => import('./components/LazyComponent')
  }
})
```

打包 SubApp2，将入口文件和异步分块一起上传到 OSS 或 CDN。在主应用的 `resources` 中用 `SubApp2` 作为键，配置入口资源的 URL 数组。

在 SubApp1 中，用 Vue 异步组件工厂调用 `VueMfe.Lazy`。路径的第一段是子应用前缀，后两段对应上面暴露的 `components.LazyComponent`。

```js
import VueMfe from 'vue-mfe'

export default {
  name: 'PageIndex',
  components: {
    LazyComponent: () => VueMfe.Lazy('SubApp2.components.LazyComponent')
  }
}
```

## License

[Anti@996](./LICENSE)

## Thanks

If it has any help or inspiration, please give me a star to lights up my days. And if you have any confusing problem just make an issue, I'll fix or answer it when I see that.
