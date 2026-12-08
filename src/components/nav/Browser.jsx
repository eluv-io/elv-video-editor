import BrowserStyles from "@/assets/stylesheets/modules/browser.module.scss";

import React, {useState, useEffect} from "react";
import {observer} from "mobx-react-lite";
import {
  rootStore,
  browserStore,
  compositionStore,
  editStore,
  groundTruthStore,
  videoStore,
  aiStore,
  aiTaggingStore
} from "@/stores";
import {Capitalize, CreateModuleClassMatcher, JoinClassNames} from "@/utils/Utils.js";
import {
  AsyncButton,
  Confirm,
  CopyableField,
  FormSelect,
  FormTextInput,
  Icon,
  IconButton,
  Linkish,
  Loader, Modal,
  StyledButton
} from "@/components/common/Common";
import SVG from "react-inlinesvg";
import {Redirect, Route, useParams, Switch, useLocation, useSearchParams} from "wouter";
import UrlJoin from "url-join";
import {Select, Tabs, Tooltip, Progress, Menu, Checkbox, Autocomplete, RingProgress} from "@mantine/core";
import {GroundTruthPoolForm, GroundTruthPoolSaveButton} from "@/components/ground_truth/GroundTruthForms.jsx";
import SearchSettings from "@/components/search/SearchSettings.jsx";
import {Dropzone, IMAGE_MIME_TYPE} from "@mantine/dropzone";
import InfiniteScroll from "@/components/common/InfiniteScroll.jsx";
import {FormatTime} from "@/components/titles/TagSidebar.jsx";

import SettingsIcon from "@/assets/icons/v2/settings.svg";
import LibraryIcon from "@/assets/icons/v2/library.svg";
import ObjectIcon from "@/assets/icons/file.svg";
import VideoIcon from "@/assets/icons/v2/video.svg";
import CompositionIcon from "@/assets/icons/v2/composition.svg";
import BackIcon from "@/assets/icons/v2/back.svg";
import FirstPageIcon from "@/assets/icons/DoubleBackward.svg";
import LastPageIcon from "@/assets/icons/DoubleForward.svg";
import PageForwardIcon from "@/assets/icons/Forward.svg";
import PageBackIcon from "@/assets/icons/Backward.svg";
import DeleteIcon from "@/assets/icons/trash.svg";
import XIcon from "@/assets/icons/v2/x.svg";
import GroundTruthIcon from "@/assets/icons/v2/ground-truth.svg";
import CreateIcon from "@/assets/icons/v2/add2.svg";
import ListIcon from "@/assets/icons/v2/list.svg";
import GridIcon from "@/assets/icons/v2/source.svg";
import SearchArrowIcon from "@/assets/icons/v2/search-arrow.svg";
import SearchIcon from "@/assets/icons/v2/search.svg";
import AssetIcon from "@/assets/icons/v2/asset.svg";
import PinIcon from "@/assets/icons/v2/pin.svg";
import MusicIcon from "@/assets/icons/v2/music.svg";
import WriteInputIcon from "@/assets/icons/write-input.svg";
import PictureIcon from "@/assets/icons/picture.svg";
import PlusIcon from "@/assets/icons/v2/plus.svg";
import AISparkleIcon from "@/assets/icons/v2/ai-sparkle1.svg";
import PauseIcon from "@/assets/icons/Pause.svg";
import PlayIcon from "@/assets/icons/Play.svg";
import LinkIcon from "@/assets/icons/v2/external-link.svg";
import ClipIcon from "@/assets/icons/scissors.svg";
import UploadIcon from "@/assets/icons/fileupload.svg";
import TaggingIcon from "@/assets/icons/tagging.svg";

const S = CreateModuleClassMatcher(BrowserStyles);

const PageControls = observer(({currentPage, pages, maxSpread=15, SetPage}) => {
  const [ref, setRef] = useState(undefined);

  const width = ref?.getBoundingClientRect().width || 0;

  let spread = maxSpread;
  if(width < 600) {
    spread = Math.min(5, maxSpread);
  } else if(width < 1200) {
    spread = Math.min(9, maxSpread);
  }

  let spreadStart = Math.max(1, currentPage - Math.floor(spread / 2));
  const spreadEnd = Math.min(pages + 1, spreadStart + spread);
  spreadStart = Math.max(1, spreadEnd - spread);

  if(!pages || pages <= 1) {
    return <div className={S("page-controls")} />;
  }

  return (
    <div ref={setRef} style={width === 0 ? {opacity: 0} : {}} className={S("page-controls")}>
      <IconButton
        disabled={spreadStart <= 1}
        label="First Page"
        icon={FirstPageIcon}
        onClick={() => SetPage(1)}
        className={S("page-controls__button", "page-controls__button--arrow")}
      />
      <IconButton
        label="Previous Page"
        icon={PageBackIcon}
        disabled={currentPage <= 1}
        onClick={() => SetPage(currentPage - 1)}
        className={S("page-controls__button", "page-controls__button--arrow")}
      />
      {
        [...new Array(Math.max(1, spreadEnd - spreadStart))].map((_, index) => {
          const page = spreadStart + index;
          return (
            <IconButton
              key={`page-controls-${index}`}
              label={`Page ${page}`}
              disabled={page === currentPage}
              onClick={() => SetPage(page)}
              active={page === currentPage}
              className={S("page-controls__button")}
            >
              {page}
            </IconButton>
          );
        })
      }
      <IconButton
        label="Next Page"
        icon={PageForwardIcon}
        disabled={currentPage === pages}
        onClick={() => SetPage(currentPage + 1)}
        className={S("page-controls__button", "page-controls__button--arrow")}
      />
      <IconButton
        disabled={spreadEnd > pages}
        label="Last Page"
        icon={LastPageIcon}
        onClick={() => SetPage(pages)}
        className={S("page-controls__button", "page-controls__button--arrow")}
      />
    </div>
  );
});

let savedFilters = {};
export const SearchBar = observer(({
  placeholder,
  filterQueryParam="q",
  saveByLocation=false,
  Select,
  onSubmit,
  className=""
}) => {
  const [location] = useLocation();
  const [inputError, setInputError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState(decodeURIComponent(searchParams.get(filterQueryParam) || ""));

  const Submit = async (input) => {
    onSubmit?.(input);

    try {
      if(Select && ["ilib", "iq__", "hq__", "0x"].find(prefix => input.trim().startsWith(prefix))) {
        const result = await browserStore.LookupContent(input);

        if(!result) {
          throw "Not Found";
        }

        Select(result);
        setInput("");

        if(saveByLocation) {
          delete savedFilters[location];
        }
      } else {
        setSearchParams(prev => {
          if(input) {
            prev.set(filterQueryParam, encodeURIComponent(input.trim()));
          } else {
            prev.delete(filterQueryParam);
          }

          if(saveByLocation) {
            savedFilters[location] = input.trim();
          }

          return Object.fromEntries(prev);
        });
      }
    } catch(error) {
      setInputError(true);
    }
  };

  useEffect(() => {
    const input = savedFilters[location] || "";
    setInput(input);
    Submit(input);
  }, [location]);

  return (
    <div className={JoinClassNames(S("search-bar-container"), className)}>
      <div className={S("search-input-container")}>
        <input
          value={input}
          placeholder={placeholder || "Title, Content ID, Version Hash"}
          onFocus={() => setInputError(false)}
          onBlur={() => setInputError(false)}
          onChange={event => {
            setInput(event.target.value);
            setInputError(false);
          }}
          onKeyDown={async event => {
            if(event.key !== "Enter") { return; }

            Submit(input);
          }}
          className={S("search-bar", inputError ? "search-bar--error" : "")}
        />
        <div className={S("search-input-container__right-buttons")}>
          <IconButton
            label="Filter Results"
            icon={SearchIcon}
            onClick={() => Submit(input)}
          />

          {
            !input ? null :
              <IconButton
                label="Clear Filter"
                icon={XIcon}
                onClick={() => {
                  setInput("");
                  Submit("");
                }}
              />
          }
        </div>
      </div>
    </div>
  );
});


export const AISearchBar = observer(({basePath="~/search", initialQuery="", initialMode, onObjectSelect, clipOnly=false, placeholder, BeforeSubmit}) => {
  const lastMode = localStorage.getItem(`search-mode-${rootStore.tenantContractId}`);
  const [input, setInput] = useState(initialQuery);
  const [mode, setMode] = useState(clipOnly ? "clip" : lastMode || initialMode || "clip");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [,navigate] = useLocation();

  const indexUpdateProgress = aiStore.searchIndexUpdateProgress[aiStore.selectedSearchIndexId];

  const Submit = async ({mode, query}={}) => {
    if(aiStore.searchResults?.error) {
      aiStore.ClearSearchResults();
    }

    query = query || input;
    BeforeSubmit?.({mode, query});

    if(mode === "frame-image") {
      navigate(UrlJoin(basePath, rootStore.client.utils.B58("frame-image:")));
      return;
    }

    if(!query && mode !== "clip") {
      navigate(UrlJoin(basePath));
      return;
    }

    if(["ilib", "iq__", "hq__", "0x"].find(prefix => query.trim().startsWith(prefix))) {
      const item = await browserStore.LookupContent(query);

      if(item && Object.keys(item).length > 0) {
        return onObjectSelect ? onObjectSelect({item, navigate}) : ContentBrowserSelect({item, navigate});
      }
    }

    let term = query;
    if(mode) {
      term = `${mode}:${query.trim()}`;
    }

    navigate(UrlJoin(basePath, rootStore.client.utils.B58(term)));
  };

  useEffect(() => {
    localStorage.setItem(`search-mode-${rootStore.tenantContractId}`, mode.toString());
  }, [mode]);

  let autocompleteOptions = (aiStore.previousSearchQueries[aiStore.selectedSearchIndexId]?.[mode] || [])
    .filter(option => option.toLowerCase().includes(input?.toLowerCase()));

  if(autocompleteOptions.length === 1 && autocompleteOptions[0]?.toLowerCase() === input?.toLowerCase()) {
    autocompleteOptions = [];
  }

  return (
    <>
      <div className={S("search-bar-container")}>
        <div className={S("search-bar-container__search-icon", aiStore.customSearchSettingsActive ? "search-bar-container__search-icon--active" : "")}>
          <IconButton
            onClick={() => setShowSettingsModal(true)}
            icon={SettingsIcon}
          />
        </div>
        <div className={S("search-input-container", "search-input-container--ai")}>
          <Tooltip
            openDelay={1000}
            label={
              <div className={S("tooltip", "tooltip--uncapped")}>
                <div className={S("tooltip__item")}>
                  <div className={S("tooltip__label")}>
                    Prompt Response:
                  </div>
                  <div className={S("tooltip__content")}>
                    <p>
                      { aiStore.searchResults.currentResponse || "" }
                    </p>
                  </div>
                </div>
              </div>
            }
            disabled={mode !== "prompt" || aiStore.searchResults.prompt !== input || !aiStore.searchResults.currentResponse}
            className={S("tooltip")}
          >
            <Autocomplete
              value={input}
              comboboxProps={{ transitionProps: { transition: "fade", duration: 300, enterDelay: 100 } }}
              data={autocompleteOptions}
              placeholder={
                placeholder ? placeholder :
                  mode === "prompt" ? "Prompt the title library" :
                    mode.startsWith("frame") ? "Search for images by phrase or keyword" :
                      mode === "music" ? "Search for music by phrase or keyword" :
                        "Search within content by phrase or keyword"
              }
              onChange={value => setInput(value)}
              onOptionSubmit={value => {
                setInput(value);
                Submit({mode: mode === "frame-image" ? "frame" : mode, query: value});
              }}
              onKeyDown={async event => {
                if(event.key !== "Enter") { return; }

                Submit({mode: mode === "frame-image" ? "frame" : mode});
                //navigate(UrlJoin(basePath, rootStore.client.utils.B58(input)));
              }}
              classNames={{
                root: S("ai-search-bar"),
                wrapper: S("ai-search-bar_wrapper"),
                input: S("ai-search-bar__input"),
                dropdown: S("ai-search-bar__dropdown"),
                option: S("ai-search-bar__option"),
              }}
              leftSectionWidth={80}
              leftSection={
                <div className={S("search-input-container__button-left")}>
                  {
                    clipOnly ? null :
                      <ModeSelectionMenu
                        mode={mode}
                        setMode={mode => {
                          if(mode === "frame-image") {
                            setInput("");
                          }

                          setMode(mode);

                          if(mode === "frame-image") {
                            // Only submit if we are doing search from image
                            aiStore.ClearSearchResults();
                            Submit({mode});
                          } else {
                            setInput("");
                            if(initialQuery) {
                              navigate(basePath);
                            }
                          }
                        }}
                        className={S("search-input-container__menu-button")}
                      />
                  }
                  <Icon icon={AISparkleIcon} className={S("search-input-container__ai-icon")}/>
                </div>
              }
              rightSectionWidth={100}
              rightSection={
                <div className={S("ai-search-bar__right-actions")}>
                  {
                    !input ? null :
                      <IconButton
                        label="Clear"
                        icon={XIcon}
                        noHover
                        onClick={() => setInput("")}
                      />
                  }
                  {
                    mode !== "clip" || !indexUpdateProgress  ? null :
                      <Tooltip
                        openDelay={500}
                        label={`Search index '${aiStore.searchIndex.name}' is updating (${indexUpdateProgress.toFixed(0)}%)`}
                      >
                        <RingProgress
                          size={25}
                          thickness={3}
                          transitionDuration={500}
                          rootColor="var(--text-tertiary)"
                          sections={[{value: indexUpdateProgress, color: "var(--color-highlight"}]}
                        />
                      </Tooltip>
                  }
                  <IconButton
                    label="Search"
                    icon={SearchArrowIcon}
                    noHover
                    onClick={() => Submit({mode})}
                  />
                </div>
              }
            />
          </Tooltip>
        </div>
      </div>
      {
        !showSettingsModal ? null :
          <SearchSettings Close={() => setShowSettingsModal(false)}/>
      }
    </>
  );
});

const LiveToVodForm = observer(() => {
  const [libraries, setLibraries] = useState([]);
  const [streamDetails, setStreamDetails] = useState(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [redirect, setRedirect] = useState(undefined);

  useEffect(() => {
    if(!browserStore.liveToVodFormFields?.liveStreamId) { return; }

    Promise.all([
      browserStore.ObjectDetails({
        objectId: browserStore.liveToVodFormFields?.liveStreamId
      }),
      browserStore.ListLibraries({page: 1, perPage: 1000})
    ])
      .then(([info, libraries]) => {
        libraries = libraries.content || [];
        browserStore.SetLiveToVodFormFields({
          title: `${info.name} - VoD`,
          libraryId: libraries.find(library =>
            library?.name?.toLowerCase()?.includes("mezzanines")
          )?.id || browserStore.liveToVodFormFields.liveStreamLibraryId
        });

        setLibraries(libraries);
        setStreamDetails(info);
      });
  }, [browserStore.liveToVodFormFields?.liveStreamId]);

  if(redirect) {
    return <Redirect to={redirect} />;
  }

  if(!streamDetails) {
    return <Loader />;
  }

  return (
    <div className={S("ltv-form-container")}>
      <div className={S("ltv-form")}>
        <h1 className={S("ltv-form__header")}>
          <IconButton
            disabled={submitting}
            icon={BackIcon}
            label="Back"
            onClick={() => {
              browserStore.ClearLiveToVodFormFields();
            }}
          />
          <span>
            Create VoD from Live Stream
          </span>
        </h1>
        <div className={S("ltv-form__fields")}>
          <FormSelect
            disabled={submitting}
            label="Library"
            value={browserStore.liveToVodFormFields.libraryId}
            onChange={value => browserStore.SetLiveToVodFormFields({libraryId: value})}
            options={libraries.map((library) => ({
              value: library.id,
              label: library.name
            }))}
          />
          <FormTextInput
            disabled={submitting}
            label="Title"
            value={browserStore.liveToVodFormFields.title}
            onChange={event => browserStore.SetLiveToVodFormFields({title: event.target.value})}
          />
        </div>
        <div className={S("ltv-form__actions")}>
          {
            submitting ?
              <progress
                value={editStore.liveToVodProgress[browserStore.liveToVodFormFields.liveStreamId]}
                max={100}
                className={S("progress", "ltv-form__progress")}
              /> :
              <AsyncButton
                w={150}
                h={40}
                onClick={async () => {
                  setSubmitting(true);

                  try {
                    const vodObjectId = await editStore.RegenerateLiveToVOD({
                      liveObjectId: browserStore.liveToVodFormFields.liveStreamId,
                      title: browserStore.liveToVodFormFields.title,
                      vodObjectLibraryId: browserStore.liveToVodFormFields.libraryId
                    });

                    if(vodObjectId) {
                      setRedirect(UrlJoin("/", vodObjectId));
                    } else {
                      setSubmitting(false);
                    }
                  } catch(error) {
                    console.error(error);
                    setSubmitting(false);
                  }
                }}
              >
                Create VoD
              </AsyncButton>
          }
        </div>
      </div>
    </div>
  );
});

export const CardDisplaySwitch = observer(({showList, setShowList}) => {
  return (
    <div className={S("display-switch")}>
      <Linkish
        label="List View"
        className={S("display-switch__button", showList ? "display-switch__button--active" : "")}
        onClick={() => setShowList(true)}
      >
        <Icon icon={ListIcon} />
      </Linkish>
      <Linkish
        label="Grid View"
        className={S("display-switch__button", !showList ? "display-switch__button--active" : "")}
        onClick={() => setShowList(false)}
      >
        <Icon icon={GridIcon} />
      </Linkish>
    </div>
  );
});

const SearchImageModal = observer(({Confirm, Close}) => {
  return (
    <Modal withCloseButton={false} yOffset={90} alwaysOpened onClose={Close} className={S("image-search")}>
      <Dropzone
        py={30}
        my={15}
        mx="auto"
        accept={IMAGE_MIME_TYPE}
        className={S("image-search__upload")}
        onDrop={file => {
          aiStore.SetSearchImageFrame(file[0]);
          Confirm();
        }}
      >
        <Icon icon={UploadIcon} className={S("image-search__icon")} />
        <div className={S("image-search__text")}>
          Drag & drop an image file or click to select a file
        </div>
      </Dropzone>
    </Modal>
  );
});

const ModeSelectionMenu = observer(({mode, setMode, className=""}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  return (
    <>
      {
        !showImageModal ? null :
          <SearchImageModal
            Confirm={() => {
              setShowImageModal(false);
              setMode("frame-image");
            }}
            Close={() => setShowImageModal(false)}
          />
      }
      <Menu opened={showMenu} onChange={setShowMenu} offset={15} position="bottom-start">
        <Menu.Target>
          <IconButton
            label="Select Search Mode"
            icon={PlusIcon}
            className={className}
          />
        </Menu.Target>
        <Menu.Dropdown p={0}>
          {
            aiStore.searchCollectionIndexes.length === 0 ? null :
              <Menu.Item
                leftSection={<Icon icon={PictureIcon}/>}
                onClick={() => setShowImageModal(true)}
                className={S("search-mode-selection__option")}
              >
                Upload Image
              </Menu.Item>
          }
          <Menu.Item
            leftSection={<Icon icon={ClipIcon}/>}
            onClick={() => setMode("clip")}
            className={S("search-mode-selection__option", mode === "clip" ? "search-mode-selection__option--active" : "")}
          >
            Clip Search
          </Menu.Item>
          {
            aiStore.searchCollectionIndexes.length === 0 ? null :
              <Menu.Item
                leftSection={<Icon icon={WriteInputIcon}/>}
                onClick={() => setMode("frame")}
                className={S("search-mode-selection__option", mode.startsWith("frame") ? "search-mode-selection__option--active" : "")}
              >
                Describe Image
              </Menu.Item>
          }
          {
            !aiStore.searchIndex?.musicSupported ? null :
              <Menu.Item
                leftSection={<Icon icon={MusicIcon} />}
                onClick={() => setMode("music")}
                className={S("search-mode-selection__option", mode === "music" ? "search-mode-selection__option--active" : "")}
              >
                Music Search
              </Menu.Item>
          }

          <Menu.Item
            leftSection={<Icon icon={AISparkleIcon} />}
            onClick={() => setMode("prompt")}
            className={S("search-mode-selection__option", mode === "prompt" ? "search-mode-selection__option--active" : "")}
          >
            Prompt
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
});

export const BrowserTable = observer(({
  filter,
  filterQueryParam,
  Load,
  Select,
  defaultIcon,
  contentType = "library",
  videoOnly,
  frameRate,
  noDuration,
  LeftActions,
  Actions,
  Delete
}) => {
  const hasActiveItem = rootStore.selectedObjectId;
  const [loading, setLoading] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [content, setContent] = useState(undefined);
  const [paging, setPaging] = useState({
    page: 1,
    perPage:
      (window.innerHeight < 900 ? 8 : 10) - (hasActiveItem ? 2 : 0)
  });
  const [deleting, setDeleting] = useState(undefined);

  if(filterQueryParam) {
    filter = filter || decodeURIComponent(new URLSearchParams(window.location.search).get(filterQueryParam) || "");
  }

  const LoadPage = page => {
    if(loading) { return; }

    setPaging({page, ...paging});

    setLoading(true);
    const loaderTimeout = setTimeout(() => setShowLoader(true), 500);

    Load({...paging, page, filter})
      .then(({content, paging}) => {
        setContent(content);
        setPaging(paging);
      })
      .finally(() => {
        clearTimeout(loaderTimeout);
        setLoading(false);
        setShowLoader(false);
      });
  };

  useEffect(() => {
    if(deleting) { return; }

    LoadPage(1);
  }, [filter, deleting]);

  let table;
  if(showLoader) {
    table = (
      <div className={S("browser-table", "browser-table--loading", hasActiveItem ? "browser-table--with-active-item" : "")}>
        <Loader/>
      </div>
    );
  } else {
    table = (
      <div
        className={
          S(
            "browser-table",
            `browser-table--${contentType}`,
            LeftActions ? `browser-table--${contentType}--with-left-actions` : "",
            Actions || Delete ? `browser-table--${contentType}--with-actions` : "",
            hasActiveItem ? "browser-table--with-active-item" : "",
            noDuration ? `browser-table--${contentType}--no-duration` : ""
          )
        }
      >
        <div className={S("browser-table__row", "browser-table__row--header")}>
          {
            !LeftActions ? null :
              <div className={S("browser-table__cell", "browser-table__cell--header")}/>
          }
          <div className={S("browser-table__cell", "browser-table__cell--header")}>
            Name
          </div>
          {
            contentType !== "my-library" ? null :
              <div className={S("browser-table__cell", "browser-table__cell--header", "browser-table__cell--padded")}>
                Source Object
              </div>
          }
          {
            !["object", "composition", "my-library", "ground-truth"].includes(contentType) ? null :
              <>
                {
                  noDuration ? null :
                    <div className={S("browser-table__cell", "browser-table__cell--header", "browser-table__cell--centered")}>
                      Duration
                    </div>
                }
                <div className={S("browser-table__cell", "browser-table__cell--header", "browser-table__cell--centered")}>
                  { ["object", "composition"].includes(contentType) ? "Last Modified" : "Last Accessed" }
                </div>
              </>
          }
          {
            !["composition", "my-library"].includes(contentType) ? null :
              <div className={S("browser-table__cell", "browser-table__cell--header")} />
          }
        </div>
        {
          (content || []).map(item => {
            if(!item) {
              console.warn("Browser table missing item", content);
              return null;
            }

            let disabled, message;
            if(deleting) {
              disabled = true;
            } else if(item.forbidden) {
              disabled = true;
              message = "You do not have access to this object";
            } else if(videoOnly && !item.isVideo) {
              disabled = true;
              message = "This object does not contain video";
            } else if(frameRate && item.frameRate !== frameRate) {
              disabled = true;
              message = "The framerate of this content is incompatible with the primary source of this composition";
            }

            return (
              <Linkish
                divButton
                onClick={() => {
                  if(contentType === "library") {
                    Select({libraryId: item.id, ...item});
                  } else if(contentType === "object") {
                    Select({objectId: item.id, ...item});
                  } else {
                    Select(item);
                  }
                }}
                key={`browser-row-${item.id || item.key || item.compositionKey}`}
                disabled={disabled}
                className={
                  S(
                    "browser-table__row",
                    "browser-table__row--content",
                    disabled ? "browser-table__row--disabled" : ""
                  )
                }
              >
                {
                  !LeftActions ? null :
                    <div className={S("browser-table__cell")}>
                      {LeftActions?.({...item, disabled})}
                    </div>
                }
                <div className={S("browser-table__cell")}>
                  {
                    item.image ?
                      <img src={item.image} alt={item.name} className={S("browser-table__cell-image")}/> :
                      <SVG
                        src={
                          contentType === "ground-truth" ? GroundTruthIcon :
                            item.compositionKey ? CompositionIcon :
                              item.duration ?
                                VideoIcon : defaultIcon
                        }
                        className={S("browser-table__cell-icon")}
                      />
                  }
                  <div className={S("browser-table__row-title")}>
                    <Tooltip
                      position="top-start"
                      label={
                        <div className={S("tooltip")}>
                          <div className={S("tooltip__item")}>
                            {item.name}
                          </div>
                          {
                            !message ? null :
                              <div className={S("tooltip__item")}>
                                {message}
                              </div>
                          }
                        </div>
                      }
                      openDelay={500}
                    >
                      <div className={S("browser-table__row-title-main")}>
                        <span className={S("ellipsis")}>
                          {item.name}{item.compositionKey ? " (Composition)" : ""}
                        </span>
                        {
                          !item.isLiveStream ? "" :
                            <span
                              className={S("browser-table__live-tag", item.isLive ? "browser-table__live-tag--active" : "")}>
                              {item.isLive ? "LIVE" : "Live Stream"}
                            </span>
                        }
                      </div>
                    </Tooltip>
                    <div className={S("browser-table__row-title-id")}>
                      {
                        !["composition"].includes(contentType) ?
                          <CopyableField value={item.objectId || item.id} showOnHover>{item.id}</CopyableField> :
                          contentType !== "my-library" ? item.id :
                            `${item.objectId}${item.compositionKey ? ` - ${item.compositionKey}` : ""}`
                      }
                    </div>
                  </div>
                </div>
                {
                  // Composition source info in My Library view
                  contentType !== "my-library" ? null :
                    !item.compositionKey ?
                      <div className={S("browser-table__cell")} /> :
                      <div className={S("browser-table__cell", "browser-table__cell--padded")}>
                        <SVG src={VideoIcon} className={S("browser-table__cell-icon")} />
                        <div className={S("browser-table__row-title")}>
                          <Tooltip label={item.source?.name || ""} openDelay={500} position="top-start">
                            <div className={S("browser-table__row-title-main")}>
                              <span className={S("ellipsis")}>
                                {item.source?.name || ""}
                              </span>
                              {
                                !item?.source.isLiveStream ? "" :
                                  <span
                                    className={S("browser-table__live-tag", item.source?.isLive ? "browser-table__live-tag--active" : "")}>
                                    {item.source?.isLive ? "LIVE" : "Live Stream"}
                                  </span>
                              }
                            </div>
                          </Tooltip>
                          <div className={S("browser-table__row-title-id")}>
                            <CopyableField value={item.source?.objectId} showOnHover>{item.source?.id}</CopyableField>
                          </div>
                        </div>
                      </div>
                }
                {
                  !["object", "composition", "my-library", "ground-truth"].includes(contentType) ? null :
                    <>
                      {
                        noDuration ? null :
                          <div className={S("browser-table__cell", "browser-table__cell--centered")}>
                            {item.duration || "-"}
                          </div>
                      }
                      <div className={S("browser-table__cell", "browser-table__cell--centered")}>
                        {item.lastModified || "-"}
                      </div>
                    </>
                }
                {
                  (!Delete || !item.id) && !Actions ? null :
                    <div className={S("browser-table__cell", "browser-table__cell--centered")}>
                      {Actions?.({...item, disabled})}
                      {
                        !Delete || !item.id ? null :
                          <IconButton
                            label="Remove Item"
                            icon={contentType === "my-library" ? XIcon : DeleteIcon}
                            faded
                            disabled={deleting}
                            onClick={async event => {
                              event.stopPropagation();
                              setDeleting(true);

                              try {
                                await Delete(item);
                              } finally {
                                setDeleting(false);
                              }
                            }}
                          />
                      }
                    </div>
                }
              </Linkish>
            );
          })
        }
      </div>
    );
  }

  if(!showLoader && (!content || content.length === 0)) {
    return (
      <div className={S("browser-table--empty")}>
        <div className={S("browser-table__message")}>
          No Results
        </div>
      </div>
    );
  }

  return (
    <div className={S("browser-table-container")}>
      {table}
      <PageControls
        currentPage={paging.page}
        pages={paging.pages}
        SetPage={page => LoadPage(page)}
      />
    </div>
  );
});

const CompositionBrowser = observer(({
  selectedObject,
  withFilterBar,
  Select,
  Back,
  className = ""
}) => {
  const [queryParams] = useSearchParams();
  const filter = decodeURIComponent(queryParams.get("q") || "");
  const [deletedChannels, setDeletedChannels] = useState([]);

  return (
    <div className={JoinClassNames(S("browser", "browser--channel"), className)}>
      {
        !withFilterBar ? null :
          <SearchBar Select={Select} />
      }
      <h1 className={S("browser__header")}>
        <IconButton
          icon={BackIcon}
          label="Back to Content"
          onClick={Back}
          className={S("browser__header-back")}
        />
        <span className={S("browser__header-last")}>
          {selectedObject.name} / Select Content
        </span>
      </h1>
      <BrowserTable
        filter={filter}
        defaultIcon={VideoIcon}
        contentType="composition"
        Select={Select}
        Load={async ({page, perPage, filter}) => {
          const content = [
            {
              id: "",
              name: `Main Content - ${selectedObject.name}`,
              objectId: selectedObject.objectId,
              duration: selectedObject.duration,
              lastModified: selectedObject.lastModified
            },
            ...(selectedObject.channels.map(channel =>
              ({id: channel.compositionKey, name: `Composition - ${channel.name || channel.label}`, ...channel})
            ))
          ]
            .filter(({id}) => !deletedChannels.includes(id))
            // Filter duplicates
            .filter(({objectId, compositionKey}, i, s) =>
              i === s.findIndex(other => other.objectId === objectId && other.compositionKey === compositionKey)
            )
            .filter(({name}) => !filter || name.toLowerCase().includes(filter.toLowerCase()));

          const total = content.length;

          return {
            content: content.slice((page - 1) * perPage, page * perPage),
            paging: {
              page,
              pages: Math.ceil(total / perPage),
              perPage
            }
          };
        }}
        Delete={async ({id, name}) => await Confirm({
          title: "Delete Composition",
          text: `Are you sure you want to delete the composition '${name}'?`,
          onConfirm: async () => {
            await compositionStore.DeleteComposition({
              objectId: selectedObject.objectId,
              compositionKey: id
            });

            setDeletedChannels([...deletedChannels, id]);
          }})}
      />
    </div>
  );
});

export const ObjectBrowser = observer(({
  libraryId,
  title,
  belowTitle,
  withFilterBar,
  filter,
  filterQueryParam="q",
  Select,
  Path,
  Back,
  backPath,
  videoOnly,
  frameRate,
  noDuration,
  LeftActions,
  Actions,
  className=""
}) => {
  const [queryParams] = useSearchParams();
  const [selecting, setSelecting] = useState(false);
  filter = filter || decodeURIComponent(queryParams.get(filterQueryParam) || "");

  useEffect(() => {
    // Ensure libraries are loaded
    browserStore.ListLibraries({});
  }, []);

  const library = browserStore.libraries?.[libraryId];

  const onSelect = async args => {
    setSelecting(true);
    try {
      await Select(args);
    } catch(error) {
      console.error(error);
    } finally {
      setSelecting(false);
    }
  };

  return (
    <div className={JoinClassNames(S("browser", "browser--object"), className)}>
      {
        !withFilterBar ? null :
          <SearchBar filterQueryParam={filterQueryParam} Select={onSelect} />
      }
      <h1 className={S("browser__header")}>
        <IconButton
          icon={BackIcon}
          label="Back to Content Libraries"
          to={backPath}
          onClick={Back}
          className={S("browser__header-back")}
        />
        {
          title ?
            <span className={S("browser__header-last")}>
              {title}
            </span> :
            <>
              <Linkish onClick={Back}>
                Content Libraries
              </Linkish>
              <span className={S("browser__header-chevron")}>➤</span>
              <span className={S("browser__header-last")}>
                {library?.name || libraryId}
              </span>
            </>
        }
      </h1>
      {belowTitle}
      <BrowserTable
        filter={filter}
        defaultIcon={ObjectIcon}
        contentType="object"
        videoOnly={videoOnly}
        frameRate={frameRate}
        noDuration={noDuration}
        Path={Path}
        Select={onSelect}
        Load={async args => await browserStore.ListObjects({libraryId, ...args})}
        LeftActions={LeftActions}
        Actions={Actions}
      />
      {
        !selecting ? null :
          <Loader className={S("browser__loader")} />
      }
    </div>
  );
});

export const LibraryBrowser = observer(({
  title,
  belowTitle,
  filter,
  withFilterBar="",
  filterQueryParam="q",
  Path,
  Select,
  className=""
}) => {
  const [queryParams] = useSearchParams();
  const [selecting, setSelecting] = useState(false);
  filter = filter || decodeURIComponent(queryParams.get(filterQueryParam) || "");

  const onSelect = async args => {
    setSelecting(true);
    try {
      await Select(args);
    } catch(error) {
      console.error(error);
    } finally {
      setSelecting(false);
    }
  };

  return (
    <div className={JoinClassNames(S("browser", "browser--library"), className)}>
      {
        !withFilterBar ? null :
          <SearchBar filterQueryParam={filterQueryParam} Select={onSelect} />
      }
      {
        !title ? null :
          <h1 className={S("browser__header")}>
            { title || "Content Libraries" }
          </h1>
      }
      {belowTitle}
      <BrowserTable
        filter={filter}
        defaultIcon={LibraryIcon}
        contentType="library"
        Select={onSelect}
        Path={Path}
        Load={async args => await browserStore.ListLibraries(args)}
      />
      {
        !selecting ? null :
          <Loader className={S("browser__loader")} />
      }
    </div>
  );
});

const ContentBrowserSelect = ({item, navigate}) => {
  let path = "/";
  if(item.libraryId) {
    path = UrlJoin("/", item.libraryId);
  }

  if(item.objectId) {
    if(item.isLiveStream && !item.isLive) {
      if(!item.vods || Object.keys(item.vods).length === 0) {
        // No vods, must create new
        browserStore.SetLiveToVodFormFields({
          liveStreamLibraryId: item.libraryId,
          liveStreamId: item.objectId
        });
      }

      path = UrlJoin("~/", Object.keys(item.vods)[0]);
    } else if(!item.isVideo) {
      if(item.metadata?.ground_truth) {
        path = UrlJoin("~/ground-truth", item.objectId);
      } else {
        path = UrlJoin("~/", item.objectId, "assets");
      }
    } else if(item.hasChannels) {
      path = UrlJoin("~/browse", path, item.objectId);
    } else {
      path = UrlJoin("~/", item.objectId);
    }
  }

  navigate(path);
};

const ContentBrowser = observer(({setSelect}) => {
  const [, navigate] = useLocation();
  const {libraryId, objectId} = useParams();

  const [selectedObject, setSelectedObject] = useState(undefined);

  useEffect(() => {
    if(!objectId) {
      setSelectedObject(undefined);
      return;
    }

    browserStore.ObjectDetails({objectId})
      .then(setSelectedObject);
  }, [objectId]);

  const Select = item => ContentBrowserSelect({item, navigate});

  useEffect(() => {
    rootStore.SetPage("source");

    setSelect(() => Select);
  }, []);

  if(objectId) {
    if(!selectedObject) { return null; }

    return (
      <CompositionBrowser
        selectedObject={selectedObject}
        Back={() => navigate(UrlJoin("/", libraryId))}
        Select={({objectId, compositionKey}) => {
          compositionStore.Reset();
          navigate(
            compositionKey ?
              UrlJoin("~/compositions", objectId, compositionKey) :
              UrlJoin("~/", objectId)
          );
        }}
      />
    );
  }

  if(libraryId) {
    return (
      <ObjectBrowser
        key={`browser-${libraryId}`}
        libraryId={libraryId}
        Back={() => navigate("/")}
        Select={Select}
      />
    );
  }

  return <LibraryBrowser Select={Select} />;
});

const MyLibrarySelect = ({id, objectId, isVideo, setRedirect}) => {
  const item = browserStore.myLibraryItems.find(item => item.id === id) || (objectId ? {objectId, isVideo} : undefined);

  if(!item) { return; }

  if(item.compositionKey) {
    setRedirect(UrlJoin("~/compositions", item.objectId, item.compositionKey));
  } else if(!item.isVideo) {
    setRedirect(UrlJoin("~/", item.objectId, "assets"));
  } else {
    setRedirect(UrlJoin("~/", item.objectId));
  }
};

const MyLibraryBrowser = observer(({setSelect, withFilterBar}) => {
  const [queryParams] = useSearchParams();
  const filter = decodeURIComponent(queryParams.get("q") || "");

  const [redirect, setRedirect] = useState(undefined);

  const Select = args => MyLibrarySelect({...args, setRedirect});

  useEffect(() => {
    setSelect(() => Select);
  }, []);

  if(redirect) {
    return <Redirect to={redirect} />;
  }

  return (
    <div className={S("browser", "browser--my-library")}>
      {
        !withFilterBar ? null :
          <SearchBar Select={Select} />
      }
      <BrowserTable
        filter={filter}
        defaultIcon={ObjectIcon}
        contentType="my-library"
        Select={Select}
        Delete={async args => browserStore.RemoveMyLibraryItem(args)}
        Load={async args => await browserStore.ListMyLibrary(args)}
      />
    </div>
  );
});

const ActiveItem = observer(() => {
  if(!rootStore.selectedObjectId) { return null; }

  return (
    <div className={S("active-item")}>
      <div className={S("active-item__header")}>
        Active Item
      </div>
      <Linkish
        to={
          compositionStore.compositionObject ?
            UrlJoin("~/compositions", compositionStore.compositionObject.objectId, compositionStore.compositionObject.compositionKey) :
            videoStore.videoObject?.isVideo ?
              UrlJoin("~/", rootStore.selectedObjectId) :
              UrlJoin("~/", rootStore.selectedObjectId, "assets")
        }
        className={S("active-item__content")}
      >
        <div className={S("active-item__icons")}>
          <Icon icon={PinIcon} className={S("active-item__icon", "active-item__icon--pin")} />
          <Icon
            icon={
              compositionStore.compositionObject ? CompositionIcon :
                videoStore.videoObject?.isVideo ? VideoIcon : AssetIcon
          }
            className={S("active-item__icon")}
          />
        </div>
        <div className={S("active-item__text")}>
          <div className={S("active-item__title")}>
            { rootStore.selectedObjectName || rootStore.selectedObjectId }
          </div>
          <CopyableField value={rootStore.selectedObjectId} showOnHover className={S("active-item__id")}>
            {rootStore.selectedObjectId}
          </CopyableField>
        </div>
      </Linkish>
    </div>
  );
});

const BrowserPage = observer(({Component}) => {
  const [filter, setFilter] = useState("");
  const [select, setSelect] = useState(undefined);
  const [location, navigate] = useLocation();

  if(browserStore.liveToVodFormFields.liveStreamId) {
    return <LiveToVodForm />;
  }

  return (
    <div className={S("browser-page")}>
      {
        aiStore.searchIndexes.length === 0 ? null :
          <AISearchBar />
      }
      <div className={S("browser-page__filters")}>
        <Tabs value={location} onChange={navigate} color="var(--text-secondary)">
          <Tabs.List fz={24} fw={800}>
            <Tabs.Tab px="xs" mr="sm" value="/" className={location.includes("my-library") ? S("tab--inactive") : ""}>
              Content
            </Tabs.Tab>
            <Tabs.Tab px="xs" value="/my-library" className={!location.includes("my-library") ? S("tab--inactive") : ""}>
              My Library
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <SearchBar
          saveByLocation
          Select={select}
          className={S("browser-page__filter-input")}
        />
      </div>
      <ActiveItem />
      <Component filter={filter} setFilter={setFilter} setSelect={setSelect} Select={Select} />
    </div>
  );
});

export const GroundTruthPoolBrowser = observer(() => {
  const [queryParams] = useSearchParams();
  const filter = decodeURIComponent(queryParams.get("q") || "");
  const [redirect, setRedirect] = useState(undefined);
  const [showCreateModal, setShowCreateModal] = useState(false);

  if(redirect) {
    return <Redirect to={redirect} />;
  }

  const Select = ({id, objectId}) => {
    const pool = groundTruthStore.pools[id] || groundTruthStore.pools[objectId];

    if(!pool) { return; }

    setRedirect(UrlJoin("/", id || objectId));
  };

  return (
    <div className={S("browser-page")}>
      {
        !showCreateModal ? null :
          <GroundTruthPoolForm
            Close={poolId => {
              setShowCreateModal(false);

              if(poolId) {
                Select({objectId: poolId});
              }
            }}
          />
      }
      <div className={S("browser", "browser--ground-truth")}>
        <SearchBar saveByLocation Select={Select}/>
        <h1 className={S("browser__header")}>All Ground Truth</h1>
        <div className={S("browser__actions")}>
          <StyledButton
            icon={CreateIcon}
            onClick={() => setShowCreateModal(true)}
          >
            New Ground Truth Pool
          </StyledButton>
        </div>
        <BrowserTable
          filter={filter}
          defaultIcon={ObjectIcon}
          contentType="ground-truth"
          noDuration
          Select={Select}
          Actions={({id}) => <GroundTruthPoolSaveButton poolId={id} icon /> }
          Delete={async ({id, name}) => await Confirm({
            title: "Delete Ground Truth Pool",
            text: `Are you sure you want to delete the ground truth pool '${name}'? This action cannot be undone.`,
            onConfirm: async () => {
              await groundTruthStore.DeleteGroundTruthPool({
                objectId: id
              });
            }
          })}
          Load={async args => await browserStore.ListGroundTruthPools(args)}
        />
      </div>
    </div>
  );
});

export const BrowserSelection = observer(({title, contentIds=[], Remove}) => {
  const [visibleItems, setVisibleItems] = useState(20);
  const [loading, setLoading] = useState(contentIds.length > 0);
  const visibleContentIds = contentIds.slice(0, visibleItems);

  useEffect(() => {
    if(contentIds.length === 0) { return; }

    const timeout = setTimeout(() => setLoading(true), 250);

    Promise.all(
      visibleContentIds.map(async objectId =>
        await rootStore.GetObjectName({objectId})
      )
    ).finally(() => {
      clearTimeout(timeout);
      setLoading(false);
    });
  }, [visibleItems, contentIds]);

  return (
    <div className={S("browser-selection")}>
      <div className={S("browser-selection__title")}>
        {title}
      </div>
      <InfiniteScroll
        withLoader
        showLoader={loading}
        Update={() => setVisibleItems(visibleItems + 20)}
        className={S("browser-selection__content")}
      >
        {
          visibleContentIds.length === 0 ?
            <div className={S("browser-selection__empty")}>
              No Content Selected
            </div> :
            visibleContentIds.map(objectId =>
              <div key={objectId} className={S("tagging-item")}>
                <div className={S("tagging-item__text")}>
                  <div className={S("tagging-item__title")}>
                    {rootStore.objectNames[objectId] || objectId}
                  </div>
                  <CopyableField value={objectId} className={S("tagging-item__id")}>
                    {objectId}
                  </CopyableField>
                </div>
                <div className={S("tagging-item__actions")}>
                  <IconButton
                    icon={XIcon}
                    label={`Remove ${name}`}
                    onClick={() => Remove(objectId)}
                    className={S("tagging-item__action")}
                  />
                </div>
              </div>
            )
        }
      </InfiniteScroll>
      <div className={S("browser-selection__count")}>
        { contentIds.length } content object{contentIds.length === 1 ? "" : "s"} selected
      </div>
    </div>
  );
});

export const TaggingStepHeader = observer(({step=1}) => {
  let backLink = "/";
  if(step >= 3) {
    backLink = "/new/configure";
  } else if(step === 2) {
    backLink = "/new";
  }

  return (
    <>
      <div className={S("tagging-step-header")}>
        <Linkish
          to={step > 1 ? "/new" : undefined}
          className={S("tagging-step", "tagging-step__active")}
        >
          <IconButton
            icon={BackIcon}
            to={backLink}
          />
          <div className={S("tagging-step__number", "tagging-step__number--active")}>
            1
          </div>
          <div className={S("tagging-step__text", step > 1 ? "tagging-step__text--active" : "")}>
            Add Content
          </div>
        </Linkish>
        <div className={S("tagging-step__separator", step > 1 ? "tagging-step__separator--active" : "")}/>
        <Linkish
          to={step > 2 ? "/new/configure" : undefined}
          className={S("tagging-step", step >= 2 ? "tagging-step__active" : "")}
        >
          <div className={S("tagging-step__number", step >= 2 ? "tagging-step__number--active" : "")}>
            2
          </div>
          <div className={S("tagging-step__text", step > 2 ? "tagging-step__text--active" : "")}>
            Model Tracks and Processors
          </div>
        </Linkish>
        <div className={S("tagging-step__separator", step > 2 ? "tagging-step__separator--active" : "")}/>
        <div className={S("tagging-step")}>
          <div className={S("tagging-step__number", step >= 3 ? "tagging-step__number--active" : "")}>
            3
          </div>
          <div className={S("tagging-step__text")}>
            Summary
          </div>
        </div>
      </div>
    </>
  );
});

export const TaggingContentBrowser = observer(() => {
  const {libraryId} = useParams();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState("browse");

  const Select = ({objectId, name}) => {
    aiTaggingStore.selectedContent.find(other => other.objectId === objectId) ?
      aiTaggingStore.RemoveSelectedContent({objectId}) :
      aiTaggingStore.AddSelectedContent({objectId, name});
  };

  return (
    <div className={S("browser-page")}>
      <TaggingStepHeader step={1}/>

      <div className={S("tagging-browser")}>
        <div className={S("tagging-browser__browser")}>
          <div className={S("browser-page__filters")}>
            <Tabs value={tab} onChange={setTab} color="var(--text-secondary)">
              <Tabs.List fz={24} fw={800}>
                <Tabs.Tab px="xs" mr="sm" value="browse" className={tab !== "browse" ? S("tab--inactive") : ""}>
                  Content
                </Tabs.Tab>
                <Tabs.Tab px="xs" value="my-library" className={tab !== "my-library" ? S("tab--inactive") : ""}>
                  My Library
                </Tabs.Tab>
              </Tabs.List>
            </Tabs>
            <SearchBar
              Select={Select}
              filterQueryParam={libraryId ? `q${libraryId}` : "q"}
              className={S("browser-page__filter-input")}
            />
          </div>
          {
            tab === "my-library" ?
              <div className={S("browser", "browser--my-library", "browser--tagging")}>
                <h1 className={S("browser__header")}>
                  My Library
                </h1>
                <BrowserTable
                  filterQueryParam="q-my-library"
                  defaultIcon={ObjectIcon}
                  contentType="object"
                  Select={Select}
                  LeftActions={({objectId, disabled}) =>
                    disabled ? null :
                      <Checkbox
                        disabled={disabled}
                        size="xs"
                        checked={!!aiTaggingStore.selectedContent.find(other => other.objectId === objectId)}
                      />
                  }
                  Delete={async args => browserStore.RemoveMyLibraryItem(args)}
                  Load={async args => await browserStore.ListMyLibrary({...args, type: "source"})}
                />
              </div> :
              libraryId ?
                <ObjectBrowser
                  className={S("browser--tagging")}
                  filterQueryParam={`q${libraryId}`}
                  libraryId={libraryId}
                  LeftActions={({objectId, disabled}) =>
                    disabled ? null :
                      <Checkbox
                        disabled={disabled}
                        size="xs"
                        checked={!!aiTaggingStore.selectedContent.find(other => other.objectId === objectId)}
                      />
                  }
                  Back={() => navigate("/new")}
                  Select={({objectId, name}) => Select({objectId, name})}
                /> :
                <LibraryBrowser
                  title="Content Libraries"
                  className={S("browser--tagging")}
                  filterQueryParam="q"
                  Select={({libraryId, objectId, name}) => {
                    if(objectId) {
                      Select({objectId, name});
                    } else {
                      navigate(UrlJoin("/", "new", libraryId));
                    }
                  }}
                />
          }
        </div>
        <BrowserSelection
          title="New Job"
          contentIds={aiTaggingStore.selectedContent.map(item => item.objectId)}
          Remove={objectId => aiTaggingStore.RemoveSelectedContent({objectId})}
        />
      </div>
      <div className={S("tagging-actions")}>
        <StyledButton to="/" variant="outline">
          Back
        </StyledButton>
        <StyledButton
          disabled={aiTaggingStore.selectedContent.length === 0}
          to="/new/configure"
        >
          Continue
        </StyledButton>
      </div>
    </div>
  );
});

export const TaggingJobBrowser = observer(() => {
  const [queryParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(decodeURIComponent(queryParams.get("q") || ""));
  const [jobList, setJobList] = useState({jobs: [], meta: {}, key: ""});
  const [status, setStatus] = useState("");
  const [model, setModel] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const perPage = 10;
  const [page, setPage] = useState(1);

  useEffect(() => {
    const key = `${filter} ${page} ${perPage} ${status} ${model} ${reloadKey}`;

    if(key !== jobList.key) {
      setLoading(true);
    }

    const Load = () => {
      aiTaggingStore.ListTaggingJobs({
        start: (page - 1) * perPage,
        limit: perPage,
        filter,
        status,
        model
      })
        .then(list => setJobList({...list, key}))
        .finally(() => setLoading(false));
    };

    Load();

    const interval = setInterval(Load, 10001);

    return () => clearInterval(interval);
  }, [filter, page, perPage, status, model, reloadKey]);

  // Get job status
  const jobs = jobList.jobs
    .map(job => ({
      ...job,
      ...(aiTaggingStore.jobStatus[job.job_id] || {}),
    }))
    .map(job => ({
      ...job,
      progress: typeof job?.progress === "undefined" ? undefined :
        parseFloat(job.progress) * 100
    }));

  return (
    <div className={S("browser-page")}>
      <div className={S("browser", "browser--tagging", "browser--tagging-jobs")}>
        <SearchBar
          placeholder="Filter by Title or Content ID"
          saveByLocation
          onSubmit={value => setFilter(value)}
        />
        <h1 className={S("browser__header")}>
          <div className={S("browser__header-item")}>
            <Icon icon={TaggingIcon} className={S("highlight")} />
            <span>AI Runtime</span>
          </div>
        </h1>
        <div className={S("browser__actions")}>
          <StyledButton
            icon={CreateIcon}
            to="/new"
          >
            New Job
          </StyledButton>
          <div className={S("browser__action", "browser__action--right")}>
            <Select
              value={model}
              onChange={value => setModel(value)}
              clearable
              data={[
                {label: "Filter by Model", value: ""},
                ...Object.keys(aiTaggingStore.modelNames)
                  .sort((a, b) => aiTaggingStore.modelNames[a] < aiTaggingStore.modelNames[b] ? -1 : 1)
                  .map(key => ({
                    label: aiTaggingStore.modelNames[key],
                    value: key,
                  }))
              ]}
            />
            <Select
              value={status}
              onChange={value => setStatus(value)}
              clearable
              data={[
                {label: "Filter by Status", value: ""},
                {label: "Running", value: "running"},
                {label: "Queued", value: "queued"},
                {label: "Succeeded", value: "succeeded"},
                {label: "Failed", value: "failed"},
                {label: "Paused", value: "cancelled"},
              ]}
            />
          </div>
        </div>
        <div className={S("browser-table-container")}>
          {
            loading ?
              <div className={S("browser-table", "browser-table--loading")}>
                <Loader/>
              </div> :
              <div className={S("browser-table", "browser-table--tagging")}>
                <div className={S("browser-table__row", "browser-table__row--header")}>
                  <div className={S("browser-table__cell", "browser-table__cell--header")}>
                    Name
                  </div>
                  <div className={S("browser-table__cell", "browser-table__cell--header")}>
                    Track
                  </div>
                  <div className={S("browser-table__cell", "browser-table__cell--header")}>
                    Start Time
                  </div>
                  <div className={S("browser-table__cell", "browser-table__cell--header")}>
                    Progress
                  </div>
                  <div className={S("browser-table__cell", "browser-table__cell--header")}>
                    Status
                  </div>
                  <div className={S("browser-table__cell", "browser-table__cell--header")} />
                </div>
                {
                  jobs.map(job =>
                    <div key={`job-${job.job_id}`} className={S("browser-table__row")}>
                      <div className={S("browser-table__cell")}>
                        <Linkish to={UrlJoin("~/", job.objectId, "tags")} className={S("browser-table__row-title")}>
                          <Tooltip
                            position="top-start"
                            label={
                              <div className={S("tooltip")}>
                                <div className={S("tooltip__item")}>
                                  {job.title}
                                </div>
                              </div>
                            }
                            openDelay={500}
                          >
                            <div className={S("browser-table__row-title-main")}>
                              <span className={S("ellipsis")}>
                                {job.title || job.objectId}
                              </span>
                            </div>
                          </Tooltip>
                          <div className={S("browser-table__row-title-id")}>
                            <CopyableField value={job.objectId} showOnHover>
                              {job.objectId}
                            </CopyableField>
                          </div>
                        </Linkish>
                      </div>
                      <div className={S("browser-table__cell")}>
                        <div className={S("browser-table__row-title")}>
                          <div className={S("browser-table__row-title-main")}>
                            {aiTaggingStore.modelNames[job.model]}
                          </div>
                          {
                            !job?.params?.caller_info?.audio_label ? null :
                              <div className={S("browser-table__row-title-id")}>
                                { job?.params?.caller_info?.audio_label }
                              </div>
                          }
                        </div>
                      </div>
                      <div className={S("browser-table__cell")}>
                        {new Date(job.created_at).toLocaleString()}
                      </div>
                      <div className={S("browser-table__cell", "browser-table__cell--progress")}>
                        {
                          ["succeeded", "failed", "cancelled"].includes(job?.status?.toLowerCase()) ? null :
                            job?.is_live && job?.tag_details?.tagged_duration ?
                              <div className={S("duration")}>
                                Analyzed up to <b>{FormatTime(job?.tag_details?.tagged_duration)}</b>
                              </div> :
                              <>

                                <div className={S("browser-table__cell-item")}>
                                  <Progress
                                    value={job?.progress || 0}
                                    max={100}
                                    transitionDuration={1000}
                                    w="100%"
                                  />
                                  <div className={S("percent")}>
                                    {(job?.progress || 0).toFixed(0)}%
                                  </div>
                                </div>
                            </>
                        }
                      </div>
                      <Tooltip
                        className={S("tooltip")}
                        openDelay={500}
                        disabled={!(job.error || job?.tag_details?.warning)}
                        label={job.error || job?.tag_details?.warning}
                      >
                        <div className={S("browser-table__cell")}>
                          {job?.status?.toLowerCase() === "cancelled" ? "Paused" : Capitalize(job?.status)}
                        </div>
                      </Tooltip>
                      <div className={S("browser-table__cell", "browser-table__cell--right")}>
                        {
                          ["succeeded", "cancelled", "failed"].includes(job?.status?.toLowerCase()) ? null :
                            <IconButton
                              small
                              icon={PauseIcon}
                              label="Pause Job"
                              onClick={async () => await Confirm({
                                title: "Pause Tagging Job",
                                text: "Are you sure you want to pause this job?",
                                onConfirm: async () => {
                                  await aiTaggingStore.PauseTaggingJob({
                                    objectId: job.objectId,
                                    model: job.model
                                  });
                                }
                              })
                              }
                            />
                        }
                        {
                          !["cancelled", "failed"].includes(job?.status?.toLowerCase()) ? null :
                            <IconButton
                              small
                              icon={PlayIcon}
                              label="Restart Job"
                              onClick={async () => await Confirm({
                                title: "Restart Tagging Job",
                                text: "Are you sure you want to restart this job?",
                                onConfirm: async () => {
                                  await aiTaggingStore.RestartTaggingJob({
                                    objectId: job.objectId,
                                    model: job.model,
                                    options: job.params,
                                    jobId: job.job_id
                                  });

                                  setPage(1);
                                  setReloadKey(reloadKey + 1);
                                }
                              })
                              }
                            />
                        }
                        <IconButton
                          small
                          icon={LinkIcon}
                          label={`Open ${job.title || job.objectId}`}
                          to={UrlJoin("~/", job.objectId, "tags")}
                        />
                        <IconButton
                          small
                          icon={DeleteIcon}
                          label="Delete Job"
                          onClick={async () => await Confirm({
                            title: "Delete Tagging Job",
                            text: "Are you sure you want to delete this job?",
                            onConfirm: async () => {
                              await aiTaggingStore.DeleteTaggingJob({
                                objectId: job.objectId,
                                jobId: job.job_id
                              });

                              setPage(1);
                              setReloadKey(reloadKey + 1);
                            }
                          })
                          }
                        />
                      </div>
                    </div>
                  )
                }
              </div>
          }
        </div>
        <PageControls
          currentPage={page}
          pages={Math.max(1, Math.ceil((jobList?.meta?.total || 0) / perPage))}
          SetPage={setPage}
        />
      </div>
    </div>
  );
});

export const SearchIndexContentBrowser = observer(({contentIds, setContentIds}) => {
  const [libraryId, setLibraryId] = useState(undefined);

  const Select = ({objectId}) => {
    contentIds.find(id => id === objectId) ?
      setContentIds(contentIds.filter(id => id !== objectId)) :
      setContentIds([objectId, ...contentIds]);
  };

  return (
    <>
      <SearchBar filterQueryParam="si" Select={Select} />
      <div className={S("search-index-content-browser")}>
        {
          libraryId ?
            <ObjectBrowser
              filterQueryParam="si"
              libraryId={libraryId}
              videoOnly
              Back={() => setLibraryId(undefined)}
              LeftActions={({objectId, disabled}) =>
                disabled ? null :
                  <Checkbox
                    disabled={disabled}
                    size="xs"
                    checked={!!contentIds.find(id => id === objectId)}
                  />
              }
              Select={({objectId, name}) => Select({objectId, name})}
              className={S("search-index-content-browser__browser")}
            /> :
            <LibraryBrowser
              filterQueryParam="si"
              title="Content Libraries"
              className={S("search-index-content-browser__browser")}
              Select={({libraryId, objectId, name}) => {
                if(objectId) {
                  Select({objectId, name});
                } else {
                  setLibraryId(libraryId);
                }
              }}
            />
        }
        <BrowserSelection
          title="Source Content"
          contentIds={contentIds}
          className={S("browser-selection--search-index")}
          Remove={objectId => setContentIds(contentIds.filter(id => id !== objectId))}
        />
      </div>
      </>
  );
});

const BrowserRoutes = observer(() => {
  return (
    <Switch>
      <Route exact path="/my-library">
        <BrowserPage Component={MyLibraryBrowser}/>
      </Route>
      <Route exact path="/:libraryId?/:objectId?">
        <BrowserPage Component={ContentBrowser}/>
      </Route>
    </Switch>
  );
});

export default BrowserRoutes;
